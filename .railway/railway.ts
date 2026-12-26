import { defineRailway, github, project, service } from "railway/iac";

/**
 * How the server runs on Railway. The job `railway` in `.github/workflows/ci.yml` puts changes here on Railway,
 * and undoes what was changed in the dashboard. The variables are only there: this file never reads or writes them.
 */
export default defineRailway(() => {
  const moonfall = service("moonfall", {
    source: github("Wenish/moonfall", { branch: "main", checkSuites: false }),
    build: {
      builder: "RAILPACK",
      buildEnvironment: "V3",
      buildCommand: "",
      // Only a change to one of these deploys, because that ends the matches being played.
      // `test/railway.test.ts` fails when the server needs a file that isn't in here
      watchPatterns: [
        "/src/*.ts",
        "/src/rooms/**",
        "/src/shared/**",
        "/prisma/**",
        "/prisma.config.ts",
        "/package.json",
        "/package-lock.json",
        "/tsconfig.json",
        "/vite.config.ts",
      ],
    },
    start: "node dist/server/server.mjs",
    healthcheck: "/health/live",
    preDeploy: "npm run db:deploy",
    // Never more than one: the café and all matches are in one process
    replicas: { "europe-west4-drams3a": 1 },
  });

  return project("acceptable-dedication", {
    variables: { managed: false },
    resources: [moonfall],
  });
});
