// Offline checks for the source data and the files consumed by the reader.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = file => JSON.parse(readFileSync(file,"utf8"));
const dir = "public/banis/jaap-sahib/";
const manifest = read(dir+"manifest.json");
const [track] = manifest.tracks;
const lines = read(dir+"lines.json");
const words = read(dir+"word-times-cs.json");
const glossary = read(dir+"glossary.json");
const coverage = read("lib/coverage.json")["jaap-sahib"];
assert.deepEqual(lines, read("public/jaap-lines.json"));
assert.deepEqual(words, read("public/jaap-word-times-cs.json"));
assert.equal(track.source, read("scripts/recordings.json")[4]);
assert.equal(track.id, 4);
assert.equal(lines.length, 808);
assert.equal(lines[0].text, "ਸ੍ਰੀ ਵਾਹਿਗੁਰੂ ਜੀ ਕੀ ਫਤਹ ॥");
assert.equal(lines[0].start, 0);
assert.equal(lines[1].text, "ੴ ਸਤਿਗੁਰ ਪ੍ਰਸਾਦਿ ॥");
assert.equal(lines[1].start, 6.5);
assert.equal(words.length, lines.length);
assert.equal(lines.at(-1).verse, 199);
assert.equal(manifest.lines, lines.length);
assert.equal(coverage.lines, manifest.lines);
assert.equal(coverage.timed, manifest.timed);
let timed = 0, last = null, count = 0;
for (const [i, line] of lines.entries()) {
  const label = "Line " + (i+1);
  const row = words[i];
  if (line.start === null) {
    assert.equal(line.end, null, label);
    assert.deepEqual(row, [], label);
    continue;
  }
  const tokens = line.text.split(/\s+/).filter(t => Object.hasOwn(glossary,t));
  assert.equal(row.length, tokens.length, label);
  assert.ok(line.start >= 0 && line.start < line.end, label);
  if (last !== null) assert.equal(last, line.start, label);
  assert.equal(row[0] / 100, line.start, label);
  for (const [j,t] of row.entries()) {
    assert.ok(Number.isInteger(t) && t / 100 < line.end, label);
    if (j) assert.ok(row[j-1] < t, label);
  }
  timed++;
  count += row.length;
  last = line.end;
}
assert.equal(track.lines, timed);
assert.equal(manifest.timed, timed);
assert.equal(last, track.duration);
console.log({timed, words:count, duration:last});
