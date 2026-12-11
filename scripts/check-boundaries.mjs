#!/usr/bin/env node
/**
 * Grenzprüfung Oberfläche ↔ Server (T2a: Fehler, bricht `npm run build` ab).
 *
 * Oberflächen-Dateien = alles mit "use client" UND alles unter src/components/.
 * Sie dürfen nichts aus Servermodulen importieren, auch nicht per `import type`:
 * - direkt verboten: Prisma, `@/lib/db`, `next/headers`, `server-only`
 * - Servermodul = Datei unter src/app/api/ oder eine Datei, die (über Laufzeit-Importe,
 *   auch über mehrere Stufen) Prisma, `@/lib/db`, `next/headers`, `server-only` oder
 *   Node-Builtins (`node:…`) lädt.
 * Gemeinsame Typen gehören nach `@stayclean/shared` (packages/shared/src/views.ts).
 * ESLint ist im Projekt nicht eingerichtet, darum ein eigenes Skript (`npm run check:boundaries`).
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const FORBIDDEN_IN_CLIENT = [
  /^@prisma\/client(\/|$)/,
  /^prisma(\/|$)/,
  /^@\/lib\/db$/,
  /^next\/headers$/,
  /^server-only$/,
];
/** Laufzeit-Importe, die ein Modul zum Servermodul machen. */
const SERVER_MARKERS = [...FORBIDDEN_IN_CLIENT, /^node:/];

// import … from "x" | import "x" | export … from "x" | import("x") — auch mehrzeilig, ohne Semikolon im Import-Teil
const IMPORT_RE = /^\s*(import|export)\s+(type\s+)?([^;"']*?)\s*from\s+["']([^"']+)["']|^\s*import\s+["']([^"']+)["']|\bimport\(\s*["']([^"']+)["']\s*\)/gm;

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(tsx?|jsx?|mjs)$/.test(name)) out.push(p);
  }
  return out;
}

function isClient(src) {
  // Direktive muss vor dem ersten Code stehen (Kommentare davor sind erlaubt).
  const head = src.replace(/^\s*(\/\*[\s\S]*?\*\/|\/\/[^\n]*\n|\s)*/, "");
  return /^["']use client["']/.test(head);
}

/** Alle Importe einer Datei: { spec, line, typeOnly }. */
function importsOf(src) {
  const out = [];
  for (const m of src.matchAll(IMPORT_RE)) {
    const spec = m[4] ?? m[5] ?? m[6];
    const clause = (m[3] ?? "").trim();
    // `import type {…}` oder `import { type A, type B }` (alle Namen nur Typen)
    const typeOnly = !!m[2] || /^\{\s*(type\s+[\w$]+(\s+as\s+[\w$]+)?\s*,?\s*)+\}$/.test(clause);
    out.push({ spec, line: src.slice(0, m.index).split("\n").length + (src.slice(m.index).match(/^\s*/)[0].split("\n").length - 1), typeOnly });
  }
  return out;
}

function resolveLocal(root, spec, from) {
  const base = spec.startsWith("@/") ? path.join(root, "src", spec.slice(2))
    : spec.startsWith(".") ? path.resolve(path.dirname(from), spec) : null;
  if (!base) return null;
  for (const c of [base, `${base}.ts`, `${base}.tsx`, `${base}.js`, `${base}.mjs`, path.join(base, "index.ts"), path.join(base, "index.tsx")]) {
    if (existsSync(c) && statSync(c).isFile()) return c;
  }
  return null;
}

/** Liefert alle Verstöße als { file, line, spec, reason } (Pfade relativ zu root). */
export function findViolations(root) {
  const cache = new Map();
  const serverReason = (file, stack = new Set()) => {
    if (cache.has(file)) return cache.get(file);
    if (stack.has(file)) return null;
    stack.add(file);
    const rel = path.relative(root, file).split(path.sep).join("/");
    let reason = rel.startsWith("src/app/api/") ? "API-Route" : null;
    if (!reason) {
      for (const imp of importsOf(readFileSync(file, "utf8"))) {
        if (imp.typeOnly) continue; // Typen machen ein Modul nicht zum Servermodul
        if (SERVER_MARKERS.some((re) => re.test(imp.spec))) { reason = imp.spec; break; }
        const target = resolveLocal(root, imp.spec, file);
        const sub = target && serverReason(target, stack);
        if (sub) { reason = `${path.relative(root, target).split(path.sep).join("/")} → ${sub.split(" → ").pop()}`; break; }
      }
    }
    cache.set(file, reason);
    return reason;
  };

  const found = [];
  for (const file of walk(path.join(root, "src"))) {
    const rel = path.relative(root, file);
    const src = readFileSync(file, "utf8");
    const inComponents = rel.split(path.sep).join("/").startsWith("src/components/");
    if (!inComponents && !isClient(src)) continue;
    for (const imp of importsOf(src)) {
      let reason = FORBIDDEN_IN_CLIENT.some((re) => re.test(imp.spec)) ? "verbotenes Paket" : null;
      if (!reason) {
        const target = resolveLocal(root, imp.spec, file);
        const sub = target && serverReason(target);
        if (sub) reason = `Servermodul (${sub})`;
      }
      if (reason) found.push({ file: rel, line: imp.line, spec: imp.spec, reason });
    }
  }
  return found;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const found = findViolations(root);
  for (const v of found) console.error(`Fehler: ${v.file}:${v.line} Oberfläche importiert „${v.spec}“ – ${v.reason}`);
  if (found.length) {
    console.error(`${found.length} Verstoß/Verstöße gegen die Grenze Oberfläche/Server. Gemeinsame Typen nach @stayclean/shared verschieben.`);
    process.exit(1);
  }
  console.log("Grenze Oberfläche/Server: keine Verstöße.");
}
