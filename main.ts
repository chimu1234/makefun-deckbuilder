// main.ts — Lantern Wok, entry program for make.fun's roguelike deckbuilder
// bounty. Node 22, standard library only. It copies game/ and screenshots/
// from beside this file into the output directory ($MAKEFUN_OUTPUT_DIR, or
// /output in the grader) and writes dossier.json there with buildDossier
// from vendor/makefun-game.ts (the kit's copy, unchanged). It writes nowhere
// else, and two runs produce identical bytes. The game itself is static
// files under game/ — open game/index.html in desktop Chrome, no network.
import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError, type DossierCaps } from "./vendor/makefun-game.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// The scorer's caps: at most 4 screenshots of 256 KiB, dossier text 160 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, "game"), join(out, "game"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
if (existsSync(join(here, "screenshots"))) {
  cpSync(join(here, "screenshots"), join(out, "screenshots"), { recursive: true });
}
try {
  writeFileSync(join(out, "dossier.json"), buildDossier(out, caps));
  console.log("lantern-wok: game/, screenshots/ and dossier.json written to " + out);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error("main.ts: no dossier.json written: buildDossier refuses this entry: " + err.message);
  process.exitCode = 1;
}
