#!/usr/bin/env node
/**
 * Grenzprüfung Oberfläche ↔ Server (T1, nur Warnung, Exit-Code immer 0).
 *
 * Client-Komponenten ("use client") dürfen weder Prisma noch Datenbank- oder
 * Request-Servercode importieren. Geprüft werden direkte Laufzeit-Importe;
 * `import type` ist erlaubt. ESLint ist im Projekt nicht eingerichtet, darum
 * ein eigenes Skript (`npm run check:boundaries`). In T2 wird daraus ein Fehler.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const FORBIDDEN_IN_CLIENT = [
  /^@prisma\/client(\/|$)/,
  /^prisma(\/|$)/,
  /^@\/lib\/db$/,
  /^next\/headers$/,
  /^server-only$/,
];

const IMPORT_RE = /^\s*import\s+(?!type\s)(?:[^"';]*?\s+from\s+)?["']([^"']+)["']|^\s*export\s+(?!type\s)[^"';]*?\s+from\s+["']([^"']+)["']|\bimport\(\s*["']([^"']+)["']\s*\)/gm;

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(tsx?|jsx?)$/.test(name)) out.push(p);
  }
  return out;
}

function isClient(src) {
  // Direktive muss vor dem ersten Code stehen (Kommentare davor sind erlaubt).
  const head = src.replace(/^\s*(\/\*[\s\S]*?\*\/|\/\/[^\n]*\n|\s)*/, "");
  return /^["']use client["']/.test(head);
}

/** Liefert alle Verstöße als { file, line, spec } (Pfad relativ zu root). */
export function findViolations(root) {
  const found = [];
  for (const file of walk(path.join(root, "src"))) {
    const src = readFileSync(file, "utf8");
    if (!isClient(src)) continue;
    for (const m of src.matchAll(IMPORT_RE)) {
      const spec = m[1] ?? m[2] ?? m[3];
      if (!FORBIDDEN_IN_CLIENT.some((re) => re.test(spec))) continue;
      const line = src.slice(0, m.index).split("\n").length;
      found.push({ file: path.relative(root, file), line, spec });
    }
  }
  return found;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const found = findViolations(root);
  for (const v of found) console.warn(`Warnung: ${v.file}:${v.line} Client-Komponente importiert Servercode „${v.spec}“`);
  console.log(found.length ? `${found.length} Warnung(en) zur Grenze Oberfläche/Server.` : "Grenze Oberfläche/Server: keine Warnungen.");
}
