import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";

const usage = `npm run agent -- <draft-folder> <duration-in-seconds>
Align a local audio.mp3 with input.json (array of {text, tokenIndexes}).
Use a fresh folder for each recording. Writes scores.npy and result.json
for review without changing the published library. Requires FFmpeg,
cached MMS_FA weights and the Python dependencies of force-align.py.
Uses CUDA when available, otherwise CPU. Set BANI_PYTHON to choose the Python executable.`;

function align(folder, seconds) {
  const dir = resolve(folder);
  const duration = Number(seconds);
  if (!Number.isFinite(duration) || duration <= 0) throw Error("Expected a positive duration in seconds.");
  if (!statSync(join(dir, "audio.mp3")).isFile()) throw Error("Missing audio.mp3");
  for (const file of ["scores.npy", "result.json"]) {
    if (existsSync(join(dir, file))) throw Error(file + " already exists. Use a fresh draft folder.");
  }
  const rows = JSON.parse(readFileSync(join(dir, "input.json"), "utf8").replace(/^\uFEFF/, ""));
  if (!Array.isArray(rows) || !rows.length) throw Error("Expected a non-empty array of transcript rows.");
  rows.forEach((row, i) => {
    const tokens = typeof row?.text === "string" && row.text.trim().match(/\S+/g);
    const indexes = row?.tokenIndexes;
    if (!tokens || !Array.isArray(indexes) || !indexes.length ||
        indexes.some((n,j) => !Number.isInteger(n) || n < 0 || n >= tokens.length || (j && n <= indexes[j-1]))) {
      throw Error("Invalid text or tokenIndexes at row " + (i+1));
    }
  });
  const local = join(homedir(), "AppData/Local/Python/pythoncore-3.14-64/python.exe");
  const python = process.env.BANI_PYTHON || (process.platform === "win32" ?
    (existsSync(local) ? local : "python") : "python3");
  const run = spawnSync(python, ["scripts/align-draft.py", dir, String(duration)], {stdio:"inherit"});
  if (run.error) throw run.error;
  if (run.status !== 0) throw Error("Alignment failed. Check the Python environment and audio.");
  console.log("Review", join(dir, "result.json"));
}

const args = process.argv.slice(2);
if (!args.length || args[0] === "--help") console.log(usage);
else if (args.length !== 2) { console.error(usage); process.exitCode = 1; }
else {
  try { align(...args); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
