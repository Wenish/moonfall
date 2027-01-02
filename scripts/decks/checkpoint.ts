import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import type { State } from "./search.js";

/** Raise it when the state or the search changes, so an old run isn't continued by mistake. */
const VERSION = 1;

/** Saves a run. The file is replaced in one go, so stopping in the middle leaves the last one whole. */
export function save(file: string, state: State) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(`${file}.new`, JSON.stringify({ version: VERSION, state }));
  renameSync(`${file}.new`, file);
}

export function load(file: string): State {
  const { version, state } = JSON.parse(readFileSync(file, "utf8")) as { version: number; state: State };
  if (version !== VERSION) { throw new Error(`${file} is from another version of the search`); }
  return state;
}
