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
  commands: { name: string; commandBytes: number; filesBytes: number; total: number; files: { path: string; bytes: number }[] }[];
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

  it("measures the three real entry commands", () => {
    const result = budget(workspaceRoot);
    expect(result.commands.map((command) => command.name)).toEqual(["discover-project", "plan-increment", "work-task"]);
    for (const command of result.commands) {
      expect(command.total).toBeGreaterThan(result.alwaysBytes);
      expect(command.files.length, command.name).toBeGreaterThan(0);
    }
  });

  it("normalises CRLF so Windows checkouts measure the same", () => {
    const lf = fixture({ "AGENTS.md": "x\ny\n" });
    const crlf = fixture({ "AGENTS.md": "x\r\ny\r\n" });
    expect(budget(crlf).alwaysBytes).toBe(budget(lf).alwaysBytes);
  });
});
