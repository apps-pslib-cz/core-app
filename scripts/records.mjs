#!/usr/bin/env node
// Reads and checks the project records (D-16, T-10) so that agents open single
// records instead of whole files.
//
//   node scripts/records.mjs overview [--type D,T,AC,Q,IDEA] [--open]
//   node scripts/records.mjs show <ID> [<ID>...]
//   node scripts/records.mjs check
//   node scripts/records.mjs index [--write]
//
// Add `--root <dir>` to work on another checkout (tests do). `overview`, `show`
// and `check` only read; `index --write` rewrites the table in DECISIONS.md.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const FILES = { D: "DECISIONS.md", T: "TASKS.md", AC: "SPEC.md", Q: "PROJECT.md", IDEA: "IDEAS.md" };
export const TYPES = Object.keys(FILES);
export const INDEX_START = "<!-- records:index:start -->";
export const INDEX_END = "<!-- records:index:end -->";

const TASK_STATES = { " ": "ready", "~": "wip", "!": "blocked", x: "done" };
const IDEA_STATES = ["nový", "rozpracováno", "hotovo", "odloženo", "zamítnuto"];
const IDEA_CLOSED = ["hotovo", "zamítnuto"];
const Q_STATES = ["otevřeno", "vyřešeno", "odloženo"];
const PHASES = ["sablona", "priprava", "discovery", "navrh", "planovani", "realizace", "akceptace"];
const MODELS = ["silny", "stredni", "lehky"];
const RISKS = ["A", "B", "C", "D"];
// D-1 to D-8 predate the "Schválení:" line (introduced with D-9); later ones must have it.
const LAST_DECISION_WITHOUT_APPROVAL = 8;
// D-1 to D-15 record the approval as free text; from D-16 on it is a block (see approvalFields).
const LAST_FREE_TEXT_APPROVAL = 15;
const APPROVAL_FIELDS = ["Rozsah", "Revize", "Schválil", "Datum"];

const readText = (root, file) =>
  existsSync(path.join(root, file)) ? readFileSync(path.join(root, file), "utf8").replace(/\r\n/g, "\n") : null;

/** Blanks out fenced code blocks (keeps offsets) so examples are not taken for records. */
function maskFences(text) {
  return text.replace(/```[\s\S]*?```/g, (block) => block.replace(/[^\n]/g, " "));
}

/** Slices of `text` that start at a heading matching `regex` (group 1 = ID) and end at the next heading. */
function headingSlices(text, regex) {
  const masked = maskFences(text);
  const slices = [];
  for (const match of masked.matchAll(regex)) {
    const bodyStart = match.index + match[0].length;
    const next = masked.slice(bodyStart).search(/^#{1,3} /m);
    const end = next < 0 ? text.length : bodyStart + next;
    slices.push({ id: match[1], heading: text.slice(match.index, bodyStart), text: text.slice(match.index, end).replace(/\s+$/, "") });
  }
  return slices;
}

const clip = (text, length) => {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length > length ? `${flat.slice(0, length - 1).trimEnd()}…` : flat;
};
const field = (text, name) => new RegExp(`^- ${name}: (.*)$`, "m").exec(text)?.[1].trim();

function approval(text) {
  const line = /^Schválení:(.*)$/m.exec(text);
  if (!line) return "bez-schvaleni";
  const rest = line[1].trim();
  if (rest === "" && /^Schválení:[ \t]*\n- /m.test(text)) return "schvaleno";
  if (/^čeká/i.test(rest)) return "ceka";
  return rest === "" ? "bez-schvaleni" : "schvaleno";
}

/** What is wrong with the structured `Schválení:` block of a decision (empty list = fine). */
export function approvalProblems(text) {
  const block = /^Schválení:[ \t]*\n((?:- .*\n?)+)/m.exec(text)?.[1];
  if (!block) return ["free text instead of a block"];
  const values = Object.fromEntries([...block.matchAll(/^- ([^:]+): (.*)$/gm)].map((match) => [match[1].trim(), match[2].trim()]));
  const problems = APPROVAL_FIELDS.filter((name) => !values[name]).map((name) => `missing ${name}`);
  if (values.Datum && !/^\d{4}-\d{2}-\d{2}$/.test(values.Datum)) problems.push("Datum is not RRRR-MM-DD");
  return problems;
}

export function parseRecords(root) {
  const records = [];
  const decisions = readText(root, FILES.D) ?? "";
  for (const slice of headingSlices(decisions, /^## (D-\d+)(?: (.*))?$/gm)) {
    const heading = /^## D-\d+ ?(.*)$/.exec(slice.heading)[1];
    const date = /\((\d{4}-\d{2}-\d{2})\)\s*$/.exec(heading)?.[1] ?? "–";
    const title = heading.replace(/\s*\(\d{4}-\d{2}-\d{2}\)\s*$/, "");
    let state = approval(slice.text);
    if (state === "bez-schvaleni" && idNumber(slice.id) <= LAST_DECISION_WITHOUT_APPROVAL) state = "bez-zaznamu";
    records.push({ id: slice.id, type: "D", file: FILES.D, title, date, state, closed: state !== "ceka", text: slice.text });
  }

  const ideas = readText(root, FILES.IDEA) ?? "";
  const ideaRecords = headingSlices(ideas, /^## (IDEA-\d+)$/gm).map((slice) => {
    const state = field(slice.text, "Stav") ?? "";
    return { id: slice.id, type: "IDEA", file: FILES.IDEA, title: field(slice.text, "Nazev") ?? "", state, closed: IDEA_CLOSED.includes(state), text: slice.text };
  });
  const ideaTitle = new Map(ideaRecords.map((idea) => [idea.id, idea.title]));

  const tasks = readText(root, FILES.T) ?? "";
  for (const slice of headingSlices(tasks, /^## (T-\d+)$/gm)) {
    const marker = /^Stav: \[(.)\]/m.exec(slice.text)?.[1];
    let state = TASK_STATES[marker] ?? "invalid";
    // `[~]` with the "Hotovo (date)" evidence is a verified task waiting for the human (/accept-task).
    if (state === "wip" && /^Hotovo \(\d{4}-\d{2}-\d{2}\):/m.test(slice.text)) state = "akceptace";
    let title = field(slice.text, "nazev");
    if (!title) {
      const done = /^Hotovo \(\d{4}-\d{2}-\d{2}\): (.*)$/m.exec(slice.text)?.[1] ?? "";
      const branch = /`task\/T-\d+-([a-z0-9-]+)`/.exec(done)?.[1];
      const idea = /^(IDEA-\d+)/.exec(done)?.[1];
      title = branch ? branch.replace(/-/g, " ") : ideaTitle.get(idea) ?? clip(done, 60);
    }
    records.push({ id: slice.id, type: "T", file: FILES.T, title, state, closed: state === "done", text: slice.text });
  }

  const spec = readText(root, FILES.AC) ?? "";
  const lines = spec.split("\n");
  for (let index = 0; index < lines.length; index += 1) {
    const match = /^- \[( |x)\] (AC-\d+): ?(.*)$/.exec(lines[index]);
    if (!match) continue;
    const block = [lines[index]];
    while (index + 1 < lines.length && /^ {2}\S/.test(lines[index + 1])) block.push(lines[++index]);
    const body = [match[3], ...block.slice(1).map((line) => line.trim())].join(" ");
    const title = clip(body.split(/[.;:] /)[0], 90);
    records.push({ id: match[2], type: "AC", file: FILES.AC, title, state: match[1] === "x" ? "ok" : "open", closed: match[1] === "x", text: block.join("\n") });
  }

  const project = readText(root, FILES.Q) ?? "";
  for (const slice of headingSlices(project, /^### (Q-\d+)$/gm)) {
    const state = field(slice.text, "Stav") ?? "";
    records.push({ id: slice.id, type: "Q", file: FILES.Q, title: clip(field(slice.text, "Otázka") ?? "", 90), state, closed: state === "vyřešeno", text: slice.text });
  }
  records.push(...ideaRecords);
  return records;
}

const idNumber = (id) => Number(id.replace(/\D/g, ""));
const sortRecords = (list) =>
  [...list].sort((a, b) => TYPES.indexOf(a.type) - TYPES.indexOf(b.type) || idNumber(a.id) - idNumber(b.id));

export function overview(root, { types = TYPES, open = false } = {}) {
  return sortRecords(parseRecords(root))
    .filter((record) => types.includes(record.type) && !(open && record.closed))
    .map((record) => `${record.id} | ${record.state} | ${clip(record.title, 100)}${record.date && record.date !== "–" ? ` (${record.date})` : ""}`);
}

export function show(root, ids) {
  const byId = new Map(parseRecords(root).map((record) => [record.id, record]));
  const missing = ids.filter((id) => !byId.has(id));
  return { missing, text: ids.filter((id) => byId.has(id)).map((id) => `[${byId.get(id).file}]\n${byId.get(id).text}`).join("\n\n") };
}

export function buildIndex(root) {
  const rows = parseRecords(root)
    .filter((record) => record.type === "D")
    .sort((a, b) => idNumber(a.id) - idNumber(b.id))
    .map((record) => `| ${record.id} | ${record.title.replace(/\|/g, "\\|")} | ${record.date} |`);
  return ["| ID | Název | Datum |", "| --- | --- | --- |", ...rows].join("\n");
}

export function check(root) {
  const fails = [];
  const warns = [];
  const records = parseRecords(root);
  const texts = Object.fromEntries(Object.entries(FILES).map(([type, file]) => [type, readText(root, file)]));
  for (const [type, text] of Object.entries(texts)) {
    if (text === null) fails.push(`${FILES[type]}: file is missing`);
    else if (/^(<{7} |>{7} )/m.test(text)) fails.push(`${FILES[type]}: unresolved merge conflict markers`);
  }

  const seen = new Set();
  for (const record of records) {
    if (seen.has(record.id)) fails.push(`${record.id}: duplicate ID`);
    seen.add(record.id);
  }
  const ids = new Set(records.map((record) => record.id));

  for (const record of records.filter((r) => r.type === "T")) {
    const { id, text, state } = record;
    if (state === "invalid") fails.push(`${id}: missing or invalid "Stav: [ |~|!|x]"`);
    if (state === "done" && !/^## T-\d+\nHotovo \(\d{4}-\d{2}-\d{2}\): .+/.test(text)) fails.push(`${id}: done task must start with "Hotovo (RRRR-MM-DD): ..."`);
    if (state !== "done" && state !== "invalid" && state !== "akceptace") {
      if (!field(text, "nazev")) fails.push(`${id}: open task needs "- nazev:"`);
      if (!/^Hotovo, když: .+/m.test(text)) fails.push(`${id}: open task needs "Hotovo, když:"`);
    }
    const acceptance = /^Akceptace \(.*$/m.exec(text)?.[0];
    if (acceptance !== undefined) {
      if (state !== "done") fails.push(`${id}: "Akceptace" belongs only to a done task`);
      else if (!/^Akceptace \(\d{4}-\d{2}-\d{2}\): přijato( s výhradou)?, schválil \S.*$/.test(acceptance)) fails.push(`${id}: "Akceptace (RRRR-MM-DD): přijato[ s výhradou], schválil <kdo>." is malformed`);
    }
    const risk = /^Riziko: (.+)$/m.exec(text)?.[1].trim();
    if (risk && !RISKS.includes(risk)) fails.push(`${id}: Riziko "${risk}" is not A-D`);
    const model = /^Model: (.+)$/m.exec(text)?.[1].trim();
    if (model && !MODELS.includes(model)) fails.push(`${id}: Model "${model}" is not ${MODELS.join("|")}`);
    for (const line of text.matchAll(/^(Závisí na|Splňuje): (.*)$/gm)) {
      for (const ref of line[2].match(/\b(?:T|AC)-\d+\b/g) ?? []) {
        if (!ids.has(ref)) fails.push(`${id}: "${line[1]}" names unknown ${ref}`);
      }
    }
  }

  for (const record of records.filter((r) => r.type === "IDEA")) {
    const names = [...record.text.matchAll(/^- ([A-Za-z]+):/gm)].map((match) => match[1]);
    if (names.join(",") !== "Nazev,Navrh,Stav,Vazby") fails.push(`${record.id}: fields must be Nazev, Navrh, Stav, Vazby (found ${names.join(",") || "none"})`);
    if (!IDEA_STATES.includes(record.state)) fails.push(`${record.id}: Stav "${record.state}" is not ${IDEA_STATES.join("|")}`);
  }
  for (const record of records.filter((r) => r.type === "Q")) {
    if (!Q_STATES.includes(record.state)) fails.push(`${record.id}: Stav "${record.state}" is not ${Q_STATES.join("|")}`);
  }
  for (const record of records.filter((r) => r.type === "D")) {
    if (!record.title) fails.push(`${record.id}: heading has no title`);
    if (record.state === "bez-schvaleni") fails.push(`${record.id}: no "Schválení:" line (only D-1 to D-${LAST_DECISION_WITHOUT_APPROVAL} may lack it)`);
    if (idNumber(record.id) > LAST_FREE_TEXT_APPROVAL && record.state === "schvaleno") {
      const problems = approvalProblems(record.text);
      if (problems.length) fails.push(`${record.id}: Schválení needs ${APPROVAL_FIELDS.join(", ")} as bullets (${problems.join("; ")})`);
    }
  }

  const phase = /^- Fáze: `([^`]+)`/m.exec(texts.Q ?? "")?.[1];
  if (texts.Q !== null && !PHASES.includes(phase ?? "")) fails.push(`PROJECT.md: phase "${phase}" is not ${PHASES.join("|")}`);

  for (const [type, text] of Object.entries(texts)) {
    for (const link of (text ?? "").matchAll(/\]\((?:TASKS|IDEAS|SPEC|PROJECT|DECISIONS)\.md#((?:t|idea|q)-\d+)\)/g)) {
      const id = link[1].toUpperCase();
      if (!ids.has(id)) fails.push(`${FILES[type]}: link to missing ${id}`);
    }
  }

  const decisions = texts.D ?? "";
  const start = decisions.indexOf(INDEX_START);
  const end = decisions.indexOf(INDEX_END);
  if (start < 0 || end < start) fails.push("DECISIONS.md: index markers missing");
  else if (decisions.slice(start + INDEX_START.length, end).trim() !== buildIndex(root)) {
    fails.push("DECISIONS.md: index is stale - run `node scripts/records.mjs index --write`");
  }
  return { fails, warns, count: records.length };
}

export function writeIndex(root) {
  const file = path.join(root, FILES.D);
  const text = readFileSync(file, "utf8");
  const eol = text.includes("\r\n") ? "\r\n" : "\n";
  const lf = text.replace(/\r\n/g, "\n");
  const start = lf.indexOf(INDEX_START);
  const end = lf.indexOf(INDEX_END);
  if (start < 0 || end < start) throw new Error("DECISIONS.md: index markers missing");
  const next = `${lf.slice(0, start + INDEX_START.length)}\n${buildIndex(root)}\n${lf.slice(end)}`;
  if (next !== lf) writeFileSync(file, eol === "\n" ? next : next.replace(/\n/g, "\r\n"), "utf8");
  return next !== lf;
}

function main(args) {
  const rootIndex = args.indexOf("--root");
  const root = rootIndex >= 0 ? path.resolve(args[rootIndex + 1]) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const [command, ...params] = rootIndex >= 0 ? args.filter((_, index) => index !== rootIndex && index !== rootIndex + 1) : args;
  if (command === "overview") {
    const typeIndex = params.indexOf("--type");
    const types = typeIndex >= 0 ? params[typeIndex + 1].split(",").map((type) => type.toUpperCase()) : TYPES;
    const bad = types.filter((type) => !TYPES.includes(type));
    if (bad.length) return fail(`unknown type ${bad.join(",")} (use ${TYPES.join(",")})`);
    console.log(overview(root, { types, open: params.includes("--open") }).join("\n"));
    return 0;
  }
  if (command === "show") {
    if (params.length === 0) return fail("usage: show <ID> [<ID>...]");
    const result = show(root, params);
    if (result.text) console.log(result.text);
    if (result.missing.length) return fail(`unknown ID: ${result.missing.join(", ")}`);
    return 0;
  }
  if (command === "check") {
    const result = check(root);
    for (const message of result.warns) console.log(`WARN ${message}`);
    for (const message of result.fails) console.log(`FAIL ${message}`);
    console.log(result.fails.length ? `records check: FAIL (${result.fails.length} problems, ${result.count} records)` : `records check: PASS (${result.count} records, ${result.warns.length} warnings)`);
    return result.fails.length ? 1 : 0;
  }
  if (command === "index") {
    if (params.includes("--write")) {
      console.log(writeIndex(root) ? "DECISIONS.md: index updated" : "DECISIONS.md: index already current");
    } else {
      console.log(buildIndex(root));
    }
    return 0;
  }
  return fail("usage: records.mjs overview [--type D,T,AC,Q,IDEA] [--open] | show <ID>... | check | index [--write]");
}

function fail(message) {
  console.error(message);
  return 2;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}
