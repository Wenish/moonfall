import { defineConfig } from "vite";
import { colyseus } from "colyseus/vite";

/** Hosts like Railway say which port to listen on. The plugin writes this into the built server as it is, so it's read at the start. */
const port = "Number(process.env.PORT) || 2567" as unknown as number;

export default defineConfig(({ mode }) => ({
  // itch.io serves the client from a subfolder, so asset paths must be relative
  base: "./",
  build: { outDir: "dist/client", chunkSizeWarningLimit: 2048 },
  plugins: [
    // `--mode client` builds only the static client, for itch.io
    ...(mode === "client" ? [] : [colyseus({ serverEntry: "/src/app.config.ts", port })]),
  ],
}));
