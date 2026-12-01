#!/usr/bin/env node
// Measures how many bytes an entry command makes the agent read (D-16, T-9).
//
// Source of truth is the command itself: the "## Load first" section lists what
// it opens. Always loaded files (CLAUDE.md imports AGENTS.md) are counted once.
// What the section may name (D-16):
//   `FILE.md`                      read whole - its real size
//   `FILE.md#sections`             read in parts - SECTION_ALLOWANCE (assumption)
//   `node scripts/records.mjs overview ...`   its real output
//   `node scripts/records.mjs show ...`       SHOW_ALLOWANCE once (assumption: a few records)
// Bytes are not tokens - the ratio differs for Czech and English text - but they
// compare two versions of the same documents reliably.
//
//   node scripts/context-budget.mjs [--root <dir>] [--json]
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { TYPES, overview } from "./records.mjs";

export const SECTION_ALLOWANCE = 3000;
export const SHOW_ALLOWANCE = 4000;
export const ENTRY_COMMANDS = ["discover-project", "plan-increment", "work-task", "accept-task"];
export const ALWAYS_LOADED = ["CLAUDE.md", "AGENTS.md"];

const read = (root, relative) => readFileSync(path.join(root, relative), "utf8").replace(/\r\n/g, "\n");
const bytes = (text) => Buffer.byteLength(text, "utf8");

/** Text of the "## Load first" section of a command (empty when missing). */
export function loadFirstSection(commandText) {
  const match = /^## Load first[^\n]*\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(commandText);
  return match ? match[1] : "";
}

/** Existing project files named in backticks in the section (whole-file reads). */
export function referencedFiles(section, root) {
  const found = new Set();
  for (const match of section.matchAll(/`([A-Za-z0-9_./-]+\.md)`/g)) {
    if (existsSync(path.join(root, match[1]))) found.add(match[1]);
  }
  return [...found].filter((file) => !ALWAYS_LOADED.includes(file));
}

/** Parts that are not whole-file reads: partial files, overview output, show allowance. */
export function partialReads(section, root) {
  const parts = [];
  for (const match of section.matchAll(/`([A-Za-z0-9_./-]+\.md)#sections`/g)) {
    if (existsSync(path.join(root, match[1]))) parts.push({ label: `${match[1]} (sections, allowance)`, bytes: SECTION_ALLOWANCE });
  }
  for (const match of section.matchAll(/`node scripts\/records\.mjs overview([^`]*)`/g)) {
    const args = match[1].trim().split(/\s+/).filter(Boolean);
    const typeIndex = args.indexOf("--type");
    const types = typeIndex >= 0 ? args[typeIndex + 1].split(",").map((type) => type.toUpperCase()) : TYPES;
    const text = overview(root, { types, open: args.includes("--open") }).join("\n");
    parts.push({ label: `records overview${match[1]}`, bytes: Buffer.byteLength(text ? `${text}\n` : "", "utf8") });
  }
  if (/`node scripts\/records\.mjs show\b/.test(section)) parts.push({ label: "records show (allowance)", bytes: SHOW_ALLOWANCE });
  return parts;
}

export function measure(root) {
  const always = ALWAYS_LOADED.filter((file) => existsSync(path.join(root, file))).map((file) => ({
    path: file,
    bytes: bytes(read(root, file)),
  }));
  const alwaysBytes = always.reduce((sum, file) => sum + file.bytes, 0);
  const commands = ENTRY_COMMANDS.map((name) => {
    const commandPath = `.claude/commands/${name}.md`;
    if (!existsSync(path.join(root, commandPath))) return { name, missing: true };
    const text = read(root, commandPath);
    const files = referencedFiles(loadFirstSection(text), root).map((file) => ({
      path: file,
      bytes: bytes(read(root, file)),
    }));
    const parts = partialReads(loadFirstSection(text), root);
    const filesBytes = files.reduce((sum, file) => sum + file.bytes, 0);
    const partsBytes = parts.reduce((sum, part) => sum + part.bytes, 0);
    const commandBytes = bytes(text);
    return { name, commandBytes, files, filesBytes, parts, partsBytes, total: alwaysBytes + commandBytes + filesBytes + partsBytes };
  });
  return { alwaysBytes, always, commands };
}

function format(result) {
  const lines = [`Always loaded: ${result.alwaysBytes} B (${result.always.map((f) => `${f.path} ${f.bytes}`).join(", ")})`];
  for (const command of result.commands) {
    if (command.missing) {
      lines.push(`/${command.name}: command file missing`);
      continue;
    }
    lines.push(`/${command.name}: total ${command.total} B = always ${result.alwaysBytes} + command ${command.commandBytes} + files ${command.filesBytes} + parts ${command.partsBytes}`);
    for (const file of command.files) lines.push(`    ${file.path} ${file.bytes}`);
    for (const part of command.parts) lines.push(`    ${part.label} ${part.bytes}`);
  }
  return lines.join("\n");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const rootIndex = args.indexOf("--root");
  const root = rootIndex >= 0 ? path.resolve(args[rootIndex + 1]) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const result = measure(root);
  console.log(args.includes("--json") ? JSON.stringify(result, null, 2) : format(result));
}
