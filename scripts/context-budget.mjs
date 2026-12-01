#!/usr/bin/env node
// Measures how many bytes an entry command makes the agent read (D-16, T-9).
//
// Source of truth is the command itself: the "## Load first" section lists the
// files it opens. Always loaded files (CLAUDE.md imports AGENTS.md) are counted
// once. Bytes are not tokens - the ratio differs for Czech and English text -
// but they compare two versions of the same documents reliably.
//
//   node scripts/context-budget.mjs [--root <dir>] [--json]
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ENTRY_COMMANDS = ["discover-project", "plan-increment", "work-task"];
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
    const filesBytes = files.reduce((sum, file) => sum + file.bytes, 0);
    const commandBytes = bytes(text);
    return { name, commandBytes, files, filesBytes, total: alwaysBytes + commandBytes + filesBytes };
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
    lines.push(`/${command.name}: total ${command.total} B = always ${result.alwaysBytes} + command ${command.commandBytes} + files ${command.filesBytes}`);
    for (const file of command.files) lines.push(`    ${file.path} ${file.bytes}`);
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
