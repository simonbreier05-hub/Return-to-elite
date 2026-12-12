import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import * as shared from "@stayclean/shared";
import * as domainReExport from "@/lib/domain";
import { EVENT_ROLES } from "@/lib/realtime";

const ROOT = path.resolve(__dirname, "../..");
const SHARED_SRC = path.join(ROOT, "packages/shared/src");

describe("packages/shared (T1)", () => {
  it("importiert nur zod und eigene Dateien, kein Prisma, kein Node-/Next-Servercode, kein @/…", () => {
    for (const name of readdirSync(SHARED_SRC)) {
      const src = readFileSync(path.join(SHARED_SRC, name), "utf8");
      const specs = [...src.matchAll(/from\s+["']([^"']+)["']|import\(\s*["']([^"']+)["']/g)].map((m) => m[1] ?? m[2]);
      for (const spec of specs) {
        expect(spec === "zod" || spec.startsWith("./"), `${name}: ${spec}`).toBe(true);
      }
      expect(src, `${name}: process.env`).not.toMatch(/process\.env/);
    }
  });

  it("@/lib/domain reicht alle Shared-Exporte unverändert weiter", () => {
    expect(domainReExport.ROLES).toBe(shared.ROLES);
    expect(domainReExport.RoleSchema).toBe(shared.RoleSchema);
    expect(domainReExport.ImportTypeSchema).toBe(shared.ImportTypeSchema);
    expect(domainReExport.DEFAULT_SETTINGS).toBe(shared.DEFAULT_SETTINGS);
    expect(domainReExport.HOTEL).toBeDefined(); // Grundriss bleibt in src/lib/floorplan
  });

  it("Ereignisnamen stimmen mit EVENT_ROLES (Server) überein", () => {
    expect([...shared.BROADCAST_EVENTS].sort()).toEqual(Object.keys(EVENT_ROLES).sort());
    expect(new Set([...shared.BROADCAST_EVENTS, ...shared.CHAT_EVENTS]).size).toBe(
      shared.BROADCAST_EVENTS.length + shared.CHAT_EVENTS.length,
    );
  });

  it("jeder broadcast()/emitTo()-Name im Code steht in den Shared-Konstanten", () => {
    const known = new Set<string>([...shared.BROADCAST_EVENTS, ...shared.CHAT_EVENTS]);
    const walk = (d: string): string[] =>
      readdirSync(d, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? walk(path.join(d, e.name)) : /\.tsx?$/.test(e.name) ? [path.join(d, e.name)] : [],
      );
    for (const f of walk(path.join(ROOT, "src"))) {
      const src = readFileSync(f, "utf8");
      for (const m of src.matchAll(/(?:broadcast\(|emitTo\([^,]+,\s*)"([a-z]+:[a-zA-Z]+)"/g)) {
        expect(known.has(m[1]), `${path.relative(ROOT, f)}: ${m[1]}`).toBe(true);
      }
    }
  });
});

describe("Grenzprüfung Oberfläche/Server (scripts/check-boundaries.mjs, bricht den Build ab)", () => {
  it("findet heute keine Oberflächen-Datei mit Import aus Servermodulen", async () => {
    const { findViolations } = await import("../../scripts/check-boundaries.mjs");
    expect(findViolations(ROOT)).toEqual([]);
  });

  it("erkennt Prisma, Servermodule (auch transitiv, auch import type) und API-Routen; erlaubt reine Module und Server-Dateien", async () => {
    const { findViolations } = await import("../../scripts/check-boundaries.mjs");
    const dir = mkdtempSync(path.join(os.tmpdir(), "sc-boundaries-"));
    try {
      mkdirSync(path.join(dir, "src/lib"), { recursive: true });
      mkdirSync(path.join(dir, "src/components"), { recursive: true });
      mkdirSync(path.join(dir, "src/app/api/x"), { recursive: true });
      writeFileSync(path.join(dir, "src/lib/db.ts"), 'import { PrismaClient } from "@prisma/client";\nexport const prisma = new PrismaClient();\n');
      writeFileSync(path.join(dir, "src/lib/service.ts"), 'import { prisma } from "./db";\nexport type View = { id: string };\n');
      writeFileSync(path.join(dir, "src/lib/pure.ts"), 'import type { View } from "./service";\nexport const n = 1;\n');
      writeFileSync(path.join(dir, "src/app/api/x/route.ts"), "export type R = { ok: boolean };\n");
      writeFileSync(path.join(dir, "src/bad.tsx"), '"use client";\nimport { prisma } from "@/lib/db";\n');
      writeFileSync(path.join(dir, "src/typeOnly.tsx"), '"use client";\nimport type { PrismaClient } from "@prisma/client";\n');
      writeFileSync(path.join(dir, "src/components/Card.tsx"), 'import type { View } from "@/lib/service";\nimport type { R } from "@/app/api/x/route";\nimport { n } from "@/lib/pure";\nimport type { RoomStatus } from "@stayclean/shared";\n');
      writeFileSync(path.join(dir, "src/server.ts"), 'import { prisma } from "@/lib/db";\n');
      expect(findViolations(dir).map((v: { file: string; line: number; spec: string }) => [v.file, v.line, v.spec])).toEqual([
        [path.join("src", "bad.tsx"), 2, "@/lib/db"],
        [path.join("src", "components", "Card.tsx"), 1, "@/lib/service"],
        [path.join("src", "components", "Card.tsx"), 2, "@/app/api/x/route"],
        [path.join("src", "typeOnly.tsx"), 2, "@prisma/client"],
      ]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
