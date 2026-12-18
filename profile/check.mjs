import fs from "node:fs";
import assert from "node:assert/strict";
import { XMLValidator } from "fast-xml-parser";
const read = (p) => fs.readFileSync(p, "utf8");
const md = read("README.md");
const cards = [
  ...md.matchAll(/srcset="\.\/profile\/cards\/([\w-]+\.svg)"/g),
].map((m) => m[1]);
assert.equal(new Set(cards).size, 32);
assert.equal([...md.matchAll(/<img [^>]*alt="[^"]+"/g)].length, 16);
assert.equal([...md.matchAll(/<a href=/g)].length, 8);
for (const id of cards) {
  const s = read("profile/cards/" + id);
  assert.deepEqual(XMLValidator.validate(s), true, id);
  assert.match(s, /data:font\/woff2;base64,d09GM/);
  assert.match(s, /prefers-reduced-motion:reduce/);
  assert.match(s, /@keyframes/);
  assert.doesNotMatch(s, /<script|<foreignObject|\bNaN\b|\bInfinity\b|href="/);
  if (/^(stats|languages|streak)-/.test(id))
    assert.equal(s.includes("Sample data"), md.includes("Sample data"));
}
console.log(
  "Validated all 32 SVGs, font embeds, motion rules and README markup.",
);
