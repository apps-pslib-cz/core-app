import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

const workspaceRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const script = path.join(workspaceRoot, "scripts", "context-budget.mjs");
const temporaryRoots: string[] = [];

type Measurement = {
  alwaysBytes: number;
  commands: { name: string; commandBytes: number; filesBytes: number; total: number; files: { path: string; bytes: number }[]; parts: { label: string; bytes: number }[]; partsBytes: number }[];
};

function budget(root: string): Measurement {
  return JSON.parse(execFileSync("node", [script, "--root", root, "--json"], { encoding: "utf8" })) as Measurement;
}

function fixture(files: Record<string, string>): string {
  const root = mkdtempSync(path.join(os.tmpdir(), "context-budget-"));
  temporaryRoots.push(root);
  for (const [relative, content] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(root, relative)), { recursive: true });
    writeFileSync(path.join(root, relative), content, "utf8");
  }
  return root;
}

afterEach(() => {
  for (const root of temporaryRoots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe("context budget script (D-16)", () => {
  it("counts always-loaded files once and whole files named in Load first", () => {
    const root = fixture({
      "CLAUDE.md": "@AGENTS.md\n",
      "AGENTS.md": "a".repeat(100),
      "A.md": "b".repeat(30),
      "B.md": "c".repeat(20),
      "C.md": "never loaded",
      ".claude/commands/work-task.md":
        "# W\n\n## Load first (open these)\n\n1. `AGENTS.md` and `A.md`.\n2. `B.md`, `A.md` again, `missing.md`.\n\n## Execute\n\nUse `C.md` later.\n",
    });
    const result = budget(root);
    const work = result.commands.find((command) => command.name === "work-task")!;
    expect(result.alwaysBytes).toBe(11 + 100);
    expect(work.files.map((file) => file.path).sort()).toEqual(["A.md", "B.md"]);
    expect(work.filesBytes).toBe(50);
    expect(work.total).toBe(result.alwaysBytes + work.commandBytes + 50);
  });

  it("counts partial reads, the real overview output and one show allowance", () => {
    const tasks = "# Úkoly\n\n## T-1\n- nazev: Otevřený úkol\nHotovo, když: x.\nStav: [~]\n\n## T-2\nHotovo (2026-01-01): hotovo.\nStav: [x] hotovo\n";
    const root = fixture({
      "CLAUDE.md": "@AGENTS.md\n",
      "AGENTS.md": "a".repeat(10),
      "CONVENTIONS.md": "c".repeat(9000),
      "TASKS.md": tasks,
      ".claude/commands/work-task.md": [
        "# W",
        "",
        "## Load first",
        "",
        "1. `node scripts/records.mjs overview --type T --open` then `node scripts/records.mjs show T-N`.",
        "2. `CONVENTIONS.md#sections` and `TASKS.md` whole.",
        "",
      ].join("\n"),
    });
    const shown = execFileSync("node", [path.join(workspaceRoot, "scripts", "records.mjs"), "overview", "--type", "T", "--open", "--root", root], { encoding: "utf8" });
    const work = budget(root).commands.find((command) => command.name === "work-task")!;
    expect(shown.trim().split("\n")).toHaveLength(1);
    expect(work.files.map((file) => file.path)).toEqual(["TASKS.md"]);
    expect(work.partsBytes).toBe(Buffer.byteLength(shown, "utf8") + 3000 + 4000);
  });

  it("measures the four real entry commands", () => {
    const result = budget(workspaceRoot);
    expect(result.commands.map((command) => command.name)).toEqual(["discover-project", "plan-increment", "work-task", "accept-task"]);
    for (const command of result.commands) {
      expect(command.total).toBeGreaterThan(result.alwaysBytes);
      expect(command.files.length + command.parts.length, command.name).toBeGreaterThan(0);
    }
  });

  it("normalises CRLF so Windows checkouts measure the same", () => {
    const lf = fixture({ "AGENTS.md": "x\ny\n" });
    const crlf = fixture({ "AGENTS.md": "x\r\ny\r\n" });
    expect(budget(crlf).alwaysBytes).toBe(budget(lf).alwaysBytes);
  });

  // Limits follow the measurement after T-11 (D-16) with a small margin; the
  // numbers before it were 51198 / 58079 / 56861 B. Raising a limit needs a reason.
  const LIMITS: Record<string, number> = { "discover-project": 37000, "plan-increment": 30000, "work-task": 24000, "accept-task": 26000 };
  // CLAUDE.md + AGENTS.md load in every session (11 111 B after T-15, D-17).
  const ALWAYS_LIMIT = 11500;

  it("keeps the entry commands under their byte limits and off whole records files", () => {
    const result = budget(workspaceRoot);
    expect(result.alwaysBytes).toBeLessThanOrEqual(ALWAYS_LIMIT);
    for (const command of result.commands) {
      expect(command.total, `${command.name}: ${command.total} B`).toBeLessThanOrEqual(LIMITS[command.name]);
      const whole = command.files.map((file) => file.path);
      expect(whole, `${command.name} opens a records file whole`).not.toContain("DECISIONS.md");
      expect(whole, `${command.name} opens a records file whole`).not.toContain("TASKS.md");
    }
  });
});
