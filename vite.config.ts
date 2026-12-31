import { readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { defineConfig, type Plugin } from "vite";
import { colyseus } from "colyseus/vite";
import { pack } from "./src/client/pack.js";

/** Hosts like Railway say which port to listen on. The plugin writes this into the built server as it is, so it's read at the start. */
const port = "Number(process.env.PORT) || 2567" as unknown as number;

/** Puts files of the built client together that are always loaded together: itch.io takes 1000 at most. `src/client/pack.ts` reads them. */
function packs(): Plugin {
  return {
    name: "moonfall-packs",
    apply: "build",
    applyToEnvironment: ({ name }) => name === "client",
    writeBundle({ dir }) {
      const together = (folder: string, name: string, files: string[]) => {
        writeFileSync(join(folder, name), pack(files.map((file) => [file, readFileSync(join(folder, file))])));
        for (const file of files) { rmSync(join(folder, file)); }
      };
      // the figure of a rare card, how near it is and the world behind it
      const cards = join(dir, "assets/cards");
      for (const depth of readdirSync(cards).filter((file) => file.endsWith("-z.webp"))) {
        const id = depth.slice(0, -"-z.webp".length);
        together(cards, `${id}.bin`, [`${id}.webp`, depth, `${id}-back.webp`]);
      }
      // the short sounds. Music and loops are large, and loaded one at a time
      const sound = join(dir, "assets/sound");
      together(sound, "short.bin", readdirSync(sound).filter((file) => statSync(join(sound, file)).size < 100 * 1024));
    },
  };
}

export default defineConfig(({ mode }) => ({
  // itch.io serves the client from a subfolder, so asset paths must be relative
  base: "./",
  build: { outDir: "dist/client", chunkSizeWarningLimit: 2048 },
  plugins: [
    packs(),
    // `--mode client` builds only the static client, for itch.io
    ...(mode === "client" ? [] : [colyseus({ serverEntry: "/src/app.config.ts", port })]),
  ],
}));
