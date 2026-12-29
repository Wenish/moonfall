import { execFileSync } from "node:child_process";
import { appendFileSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import railway from "../../.railway/railway.js";

/** Waits until the live server fits a commit's client, for `.github/workflows/release.yml`. */
const [server] = (railway as any)({}).resources;
const patterns: string[] = server.build.watchPatterns;
/** `*` is anything in one folder, `**` anything below it. */
const rules = patterns.map((p) => new RegExp("^" + p.replace(/[.+()[\]{}^$|?\\]/g, "\\$&").replace(/\*+/g, (stars) => stars === "*" ? "[^/]*" : ".*") + "$"));

/** Whether a change to this file deploys the server. */
export const deploys = (file: string) => rules.some((rule) => rule.test("/" + file));

/** Of the files that changed between two commits, those the server needs. */
export const serverChanges = (files: string[]) => files.filter(deploys);

const isCommit = (value: unknown): value is string => typeof value === "string" && /^[0-9a-f]{7,40}$/.test(value);
const git = (...args: string[]) => execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 64 * 1024 * 1024 });

function known(commit: string) {
  try { git("cat-file", "-e", `${commit}^{commit}`); return true; } catch { return false; }
}

function isAfter(later: string, earlier: string) {
  if (later === earlier || !known(later)) { return false; }
  try { git("merge-base", "--is-ancestor", earlier, later); return true; } catch { return false; }
}

function endpoint() {
  const found = readFileSync(".env.client", "utf8").match(/^VITE_ENDPOINT=(.+)$/m)?.[1].trim();
  if (!found) { throw new Error("No VITE_ENDPOINT in .env.client"); }
  return (process.env.SERVER_ENDPOINT || found).replace(/\/$/, "");
}

async function live(base: string) {
  try {
    const res = await fetch(`${base}/health/version`, { signal: AbortSignal.timeout(10_000) });
    const { commit } = await res.json() as { commit?: unknown };
    return res.ok && isCommit(commit) ? commit : "";
  } catch { return ""; }
}

/** Whether a newer commit on `main` has passed CI already: its release comes instead of this one. */
async function overtaken(commit: string) {
  const { GITHUB_API_URL = "https://api.github.com", GITHUB_REPOSITORY, GITHUB_TOKEN } = process.env;
  if (!GITHUB_REPOSITORY) { return false; }
  const res = await fetch(`${GITHUB_API_URL}/repos/${GITHUB_REPOSITORY}/actions/workflows/ci.yml/runs?branch=main&status=success&per_page=30`, {
    headers: { Accept: "application/vnd.github+json", ...(GITHUB_TOKEN ? { Authorization: `Bearer ${GITHUB_TOKEN}` } : {}) },
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) { throw new Error(`GitHub answered ${res.status}`); }
  const { workflow_runs: runs } = await res.json() as { workflow_runs: { head_sha: string; event: string }[] };
  return runs.some(({ head_sha, event }) => event !== "pull_request" && isCommit(head_sha) && isAfter(head_sha, commit));
}

function answer(publish: boolean, why: string) {
  console.log(why);
  if (process.env.GITHUB_OUTPUT) { appendFileSync(process.env.GITHUB_OUTPUT, `publish=${publish}\n`); }
}

async function main(commit: string) {
  if (!isCommit(commit) || !known(commit)) { throw new Error(`Unknown commit ${commit}`); }
  const base = endpoint(), until = Date.now() + Number(process.env.WAIT_MINUTES || 15) * 60_000;
  git("fetch", "--quiet", "origin", "main");
  if (await overtaken(commit)) { return answer(false, `Skipped ${commit}: a newer commit has passed CI.`); }
  for (;;) {
    const running = await live(base);
    if (running && !known(running)) { git("fetch", "--quiet", "origin", "main"); }
    let missing: string[] | null = null;
    if (running && known(running)) {
      missing = serverChanges(git("diff", "--name-only", "--no-renames", running, commit).split("\n").filter(Boolean));
      if (missing.length && isAfter(running, commit)) { return answer(false, `Skipped ${commit}: the live server ${running} is newer.`); }
      if (!missing.length) {
        git("fetch", "--quiet", "origin", "main");
        if (await overtaken(commit)) { return answer(false, `Skipped ${commit}: a newer commit has passed CI.`); }
        return answer(true, `The live server ${running} fits ${commit}.`);
      }
    }
    const state = missing ? `the live server ${running} differs in ${missing.slice(0, 8).join(", ")}` : running ? `the live server runs the unknown commit ${running}` : "the live server doesn't say its commit";
    if (Date.now() >= until) { throw new Error(`Not publishing ${commit}: ${state}. Deploy ${commit} on Railway and run this workflow again.`); }
    console.log(`Waiting: ${state}`);
    await new Promise((resolve) => setTimeout(resolve, 15_000));
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv[2]).catch((e) => { console.error(`::error::${e instanceof Error ? e.message : String(e)}`); process.exit(1); });
}
