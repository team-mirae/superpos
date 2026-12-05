// Copies tokens.json and the logo files from the brand repo (team-mirae/team-mirae)
// and records its commit. The brand repo is the single source: never edit the
// copies by hand. Logo SVGs are embedded byte-for-byte, never redrawn.
import { execFileSync } from "node:child_process";
import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const repo = process.env.TEAM_MIRAE_REPO ?? join(homedir(), "Projects", "team-mirae");
const git = (...a) => execFileSync("git", ["-C", repo, ...a], { encoding: "utf8" }).trim();
if (git("status", "--porcelain", "tokens", "assets")) {
  console.error("The brand repo has uncommitted changes in tokens/ or assets/; commit them first.");
  process.exit(1);
}
const commit = git("rev-parse", "HEAD");

copyFileSync(join(repo, "tokens", "tokens.json"), "src/tokens/tokens.json");

const logos = {
  lockupHorizontal: "logos/lockup-horizontal.svg",
  lockupHorizontalOnInk: "logos/lockup-horizontal-on-ink.svg",
  lockupHorizontalKo: "logos/lockup-horizontal-ko.svg",
  lockupHorizontalJa: "logos/lockup-horizontal-ja.svg",
  markRedTile: "marks/mark-red-tile.svg",
  appIconRed: "app-icons/app-icon-red.svg",
  favicon32: "app-icons/favicon-32.svg",
  favicon16: "app-icons/favicon-16.svg",
};
const out = [
  `// Copied by scripts/brand-sync.mjs from team-mirae/team-mirae@${commit}. Do not edit.`,
  "// Each string is the brand file byte-for-byte.",
  "",
];
for (const [name, file] of Object.entries(logos))
  out.push(`/** assets/${file} */\nexport const ${name}: string = ${JSON.stringify(readFileSync(join(repo, "assets", file), "utf8"))};`);
writeFileSync("src/assets/logos.ts", out.join("\n") + "\n");
writeFileSync("src/tokens/SOURCE", `team-mirae/team-mirae@${commit}\n`);
console.log(`Synced tokens and ${Object.keys(logos).length} logo files from team-mirae/team-mirae@${commit.slice(0, 7)}. Run npm run css next.`);
