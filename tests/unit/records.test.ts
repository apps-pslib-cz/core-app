import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

const workspaceRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const script = path.join(workspaceRoot, "scripts", "records.mjs");
const temporaryRoots: string[] = [];

type Result = { status: number; stdout: string; stderr: string };

function run(root: string, ...args: string[]): Result {
  try {
    const stdout = execFileSync("node", [script, ...args, "--root", root], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    return { status: 0, stdout, stderr: "" };
  } catch (error) {
    const failure = error as { status: number; stdout: string; stderr: string };
    return { status: failure.status, stdout: failure.stdout ?? "", stderr: failure.stderr ?? "" };
  }
}

const FILES: Record<string, string> = {
  "DECISIONS.md": `# Rozhodnutí

## Index

<!-- records:index:start -->
<!-- records:index:end -->

## D-1 První rozhodnutí
Rozhodnutí: starší záznam bez schválení.

## D-9 Druhé rozhodnutí (2026-01-02)
Rozhodnutí: x.

Schválení: uživatel v chatu dne 2026-01-02.

## D-17 Třetí rozhodnutí | s pipou (2026-02-03)
Rozhodnutí: y.

Schválení: čeká na schválení.
`,
  "TASKS.md": `# Úkoly

Příklad v kódu se nesmí číst jako záznam:

\`\`\`markdown
## T-99
- nazev: vzor
Stav: [ ]
\`\`\`

## T-1
Hotovo (2026-01-03): IDEA-001, AC-1. Ve větvi \`task/T-1-prvni-krok\`. Ověřeno.
Stav: [x] hotovo

## T-2
- nazev: Druhý úkol
Cíl: něco.
Splňuje: AC-2
Závisí na: T-1
Riziko: B
Model: stredni
Hotovo, když: test projde.
Stav: [~]

## T-3
Hotovo (2026-01-05): IDEA-001. Ve větvi \`task/T-3-treti-krok\`. Čeká na přijetí člověkem.
Stav: [~]
`,
  "SPEC.md": `# Specifikace

## 5. Akceptační kritéria

- [x] AC-1: První kritérium. Pokračování věty
  na druhém řádku.
- [ ] AC-2: Druhé kritérium.

## 6. Mimo rozsah
`,
  "PROJECT.md": `# Stav

## Fáze

- Fáze: \`realizace\`

## Otevřené otázky

### Q-1
- Otázka: Která varianta?
- Blokuje: nic
- Stav: otevřeno
`,
  "IDEAS.md": `# Nápady

## IDEA-001
- Nazev: První nápad
- Navrh: Něco udělat.
- Stav: hotovo
- Vazby: [T-1](TASKS.md#t-1)
`,
};

function fixture(overrides: Record<string, (text: string) => string> = {}): string {
  const root = mkdtempSync(path.join(os.tmpdir(), "records-"));
  temporaryRoots.push(root);
  mkdirSync(root, { recursive: true });
  for (const [name, content] of Object.entries(FILES)) {
    writeFileSync(path.join(root, name), content, "utf8");
  }
  expect(run(root, "index", "--write").status).toBe(0);
  for (const [name, change] of Object.entries(overrides)) {
    const file = path.join(root, name);
    writeFileSync(file, change(readFileSync(file, "utf8")), "utf8");
  }
  return root;
}

afterEach(() => {
  for (const root of temporaryRoots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe("records.mjs overview and show (D-16)", () => {
  it("lists records one per line, ignoring examples in code blocks", () => {
    const { stdout } = run(fixture(), "overview");
    const lines = stdout.trim().split("\n");
    expect(lines.map((line) => line.split(" | ")[0])).toEqual(["D-1", "D-9", "D-17", "T-1", "T-2", "T-3", "AC-1", "AC-2", "Q-1", "IDEA-001"]);
    expect(stdout).not.toContain("T-99");
    expect(lines.find((line) => line.startsWith("D-17"))).toBe("D-17 | ceka | Třetí rozhodnutí | s pipou (2026-02-03)");
    expect(lines.find((line) => line.startsWith("T-1 "))).toBe("T-1 | done | prvni krok");
    expect(lines.find((line) => line.startsWith("T-2 "))).toBe("T-2 | wip | Druhý úkol");
    // `[~]` with the Hotovo evidence waits for the human (/accept-task).
    expect(lines.find((line) => line.startsWith("T-3 "))).toBe("T-3 | akceptace | treti krok");
  });

  it("filters by type and hides closed records with --open", () => {
    const root = fixture();
    expect(run(root, "overview", "--type", "T,AC").stdout.trim().split("\n").map((line) => line.split(" | ")[0])).toEqual(["T-1", "T-2", "T-3", "AC-1", "AC-2"]);
    expect(run(root, "overview", "--open").stdout.trim().split("\n").map((line) => line.split(" | ")[0])).toEqual(["D-17", "T-2", "T-3", "AC-2", "Q-1"]);
    expect(run(root, "overview", "--type", "X").status).toBe(2);
  });

  it("prints a single record in full, including continuation lines, and rejects unknown IDs", () => {
    const root = fixture();
    const ac = run(root, "show", "AC-1").stdout;
    expect(ac).toContain("[SPEC.md]");
    expect(ac).toContain("Pokračování věty\n  na druhém řádku.");
    expect(ac).not.toContain("AC-2");
    const several = run(root, "show", "T-2", "D-9").stdout;
    expect(several).toContain("## T-2");
    expect(several).toContain("## D-9");
    expect(several).not.toContain("D-17");
    const missing = run(root, "show", "T-2", "T-77");
    expect(missing.status).toBe(2);
    expect(missing.stderr).toContain("T-77");
  });
});

describe("records.mjs check (D-16)", () => {
  it("passes on consistent records", () => {
    const result = run(fixture(), "check");
    expect(result.stdout).toContain("records check: PASS");
    expect(result.status).toBe(0);
  });

  const mutations: [string, Record<string, (text: string) => string>, string][] = [
    ["a duplicate task ID", { "TASKS.md": (t) => `${t}\n## T-2\nHotovo (2026-01-04): kopie.\nStav: [x]\n` }, "T-2: duplicate ID"],
    ["an invalid task state", { "TASKS.md": (t) => t.replace("Stav: [~]", "Stav: [?]") }, "T-2: missing or invalid"],
    ["a done task without the Hotovo form", { "TASKS.md": (t) => t.replace("Hotovo (2026-01-03): IDEA-001", "Hotovo: IDEA-001") }, "T-1: done task must start"],
    ["an open task without nazev", { "TASKS.md": (t) => t.replace("- nazev: Druhý úkol\n", "") }, "T-2: open task needs"],
    ["an unknown dependency", { "TASKS.md": (t) => t.replace("Závisí na: T-1", "Závisí na: T-77") }, "unknown T-77"],
    ["an unknown acceptance criterion", { "TASKS.md": (t) => t.replace("Splňuje: AC-2", "Splňuje: AC-99") }, "unknown AC-99"],
    ["an invalid risk class", { "TASKS.md": (t) => t.replace("Riziko: B", "Riziko: E") }, "Riziko"],
    ["an invalid model tier", { "TASKS.md": (t) => t.replace("Model: stredni", "Model: opus") }, "Model"],
    ["a broken link to a task", { "IDEAS.md": (t) => t.replace("TASKS.md#t-1)", "TASKS.md#t-9)").replace("[T-1]", "[T-9]") }, "link to missing T-9"],
    ["an idea with a missing field", { "IDEAS.md": (t) => t.replace("- Navrh: Něco udělat.\n", "") }, "IDEA-001: fields"],
    ["an unknown idea state", { "IDEAS.md": (t) => t.replace("Stav: hotovo", "Stav: hotový") }, "IDEA-001: Stav"],
    ["an unknown open-question state", { "PROJECT.md": (t) => t.replace("Stav: otevřeno", "Stav: ???") }, "Q-1: Stav"],
    ["an unknown phase", { "PROJECT.md": (t) => t.replace("`realizace`", "`hotovo`") }, "phase"],
    ["a decision after D-8 without approval", { "DECISIONS.md": (t) => t.replace("Schválení: uživatel v chatu dne 2026-01-02.\n", "") }, "D-9: no"],
    ["a stale decision index", { "DECISIONS.md": (t) => t.replace("## D-9 Druhé rozhodnutí", "## D-9 Přejmenované rozhodnutí") }, "index is stale"],
    ["merge conflict markers", { "SPEC.md": (t) => `${t}\n<<<<<<< HEAD\nx\n>>>>>>> branch\n` }, "merge conflict"],
    ["a malformed Akceptace line", { "TASKS.md": (t) => t.replace("Ověřeno.\nStav: [x]", "Ověřeno.\nAkceptace (2026-01-04): ok.\nStav: [x]") }, "T-1: \"Akceptace"],
    ["an Akceptace line on a task still awaiting acceptance", { "TASKS.md": (t) => t.replace("člověkem.\nStav: [~]", "člověkem.\nAkceptace (2026-01-06): přijato, schválil Jana.\nStav: [~]") }, "T-3: \"Akceptace\" belongs only"],
    ["a returned task left in the done form", { "TASKS.md": (t) => t.replace("člověkem.\nStav: [~]", "člověkem.\nStav: [ ]") }, "T-3: open task needs"],
    ["a free-text approval after D-15", { "DECISIONS.md": (t) => t.replace("Schválení: čeká na schválení.", "Schválení: uživatel v chatu dne 2026-02-03.") }, "D-17: Schválení needs"],
    ["an incomplete approval block", { "DECISIONS.md": (t) => t.replace("Schválení: čeká na schválení.", "Schválení:\n- Rozsah: vše\n- Revize: abc123\n- Datum: 2026-02-03") }, "missing Schválil"],
    ["an approval block with a bad date", { "DECISIONS.md": (t) => t.replace("Schválení: čeká na schválení.", "Schválení:\n- Rozsah: vše\n- Revize: abc123\n- Schválil: Jana\n- Datum: 3. 2. 2026") }, "Datum is not"],
  ];

  it.each(mutations)("fails on %s", (_name, overrides, expected) => {
    const result = run(fixture(overrides), "check");
    expect(result.status).toBe(1);
    expect(result.stdout).toContain(expected);
    expect(result.stdout).toContain("records check: FAIL");
  });

  it("accepts a complete approval block and a valid Akceptace line", () => {
    const root = fixture({
      "DECISIONS.md": (t) => t.replace("Schválení: čeká na schválení.", "Schválení:\n- Rozsah: vše\n- Revize: abc123\n- Schválil: Jana\n- Datum: 2026-02-03"),
      "TASKS.md": (t) => t.replace("Ověřeno.\nStav: [x]", "Ověřeno.\nAkceptace (2026-01-04): přijato s výhradou, schválil Jana. Výhrada: x.\nStav: [x]"),
    });
    const result = run(root, "check");
    expect(result.stdout).toContain("records check: PASS");
    expect(run(root, "overview", "--type", "D").stdout).toContain("D-17 | schvaleno |");
  });

  it("regenerates the index idempotently and keeps CRLF line endings", () => {
    const root = fixture({ "DECISIONS.md": (t) => t.replace("## D-9 Druhé rozhodnutí", "## D-9 Přejmenované rozhodnutí").replace(/\n/g, "\r\n") });
    expect(run(root, "check").status).toBe(1);
    expect(run(root, "index", "--write").stdout).toContain("updated");
    expect(run(root, "index", "--write").stdout).toContain("already current");
    expect(run(root, "check").status).toBe(0);
    const text = readFileSync(path.join(root, "DECISIONS.md"), "utf8");
    expect(text.replace(/\r\n/g, "")).not.toContain("\n");
  });
});

describe("records.mjs on this repository (D-16)", () => {
  it("passes the records check", () => {
    const result = run(workspaceRoot, "check");
    expect(result.stdout.split("\n").filter((line) => line.startsWith("FAIL"))).toEqual([]);
    expect(result.status).toBe(0);
  });

  it("lists every decision of DECISIONS.md and shows one by ID", () => {
    const decisions = readFileSync(path.join(workspaceRoot, "DECISIONS.md"), "utf8").replace(/\r\n/g, "\n");
    const ids = [...decisions.matchAll(/^## (D-\d+)/gm)].map((match) => match[1]);
    expect(ids.length).toBeGreaterThan(14);
    const listed = run(workspaceRoot, "overview", "--type", "D").stdout.trim().split("\n").map((line) => line.split(" | ")[0]);
    expect(listed).toEqual(ids);
    expect(run(workspaceRoot, "show", "D-12").stdout).toContain("guard-main-branch");
  });

  it("pre-approves only the read-only commands in .claude/settings.json", () => {
    const settings = JSON.parse(readFileSync(path.join(workspaceRoot, ".claude/settings.json"), "utf8")) as { permissions: { allow?: string[] } };
    expect(settings.permissions.allow).toEqual([
      "Bash(node scripts/records.mjs overview:*)",
      "Bash(node scripts/records.mjs show:*)",
      "Bash(node scripts/records.mjs check:*)",
    ]);
  });
});
