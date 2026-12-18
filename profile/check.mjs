import fs from "node:fs";
import assert from "node:assert/strict";
import { XMLValidator } from "fast-xml-parser";
const read = (p) => fs.readFileSync(p, "utf8");
const data=JSON.parse(read("profile/data/github.json"));
const count=12+data.projects.length;
const md = read("README.md");
const cards = [
  ...md.matchAll(/srcset="\.\/profile\/cards\/([\w-]+\.svg)"/g),
].map((m) => m[1]);
assert.equal(new Set(cards).size, count*2);
assert.equal([...md.matchAll(/<img [^>]*alt="[^"]+"/g)].length, count);
assert.equal([...md.matchAll(/<a href=/g)].length, 5+data.projects.length);
for (const id of cards) {
  const s = read("profile/cards/" + id);
  assert.deepEqual(XMLValidator.validate(s), true, id);
  assert.match(s, /data:font\/woff2;base64,d09GM/);
  assert.match(s, /prefers-reduced-motion:reduce/);
  assert.match(s, /@keyframes/);
  assert.doesNotMatch(s,/<script|<foreignObject| (?:x|y|width|height)="(?:NaN|Infinity)"/);
  if(id.startsWith("about-"))for(const e of data.log)assert(s.includes(e.oid.slice(0,7)));
}
console.log("Validated "+cards.length+" SVGs and README.");
