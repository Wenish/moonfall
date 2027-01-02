import { playMatch, type Job } from "./play.js";

process.on("message", ({ id, jobs }: { id: number; jobs: Job[] }) => { process.send({ id, results: jobs.map(playMatch) }); });
process.on("disconnect", () => process.exit());
