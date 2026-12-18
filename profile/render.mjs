import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import sharp from "sharp";
import subset from "subset-font";
import * as logos from "simple-icons";
process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const C = JSON.parse(fs.readFileSync("config.json", "utf8")),
  font = fs.readFileSync(
    "../node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-600-normal.woff2",
  );
const list = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
const hash = (t) => createHash("sha1").update(t).digest("hex").slice(0, 7);
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const iso = (t) => new Date(t).toISOString().slice(0, 10);
const rand = (i) => parseInt(hash(String(i)), 16) / 0x10000000;
const D = fs.existsSync("data/github.json") ? JSON.parse(fs.readFileSync("data/github.json","utf8")) : null;
if(D?.username !== C.username || !D.days?.length || !Array.isArray(D.log) || !Array.isArray(D.projects)){
  throw Error("Run Profile cards on GitHub or run npm run fetch with GITHUB_TOKEN first. Keeping existing cards.");
}
const localDate = d => new Intl.DateTimeFormat("sv-SE",{timeZone:C.timeZone,year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(d));
const clean = value => String(value??"").replace(/[\p{Cc}\p{Cf}\p{Cs}\uFFFE\uFFFF]/gu," ").replace(/\s+/g," ").trim();
const clip = (s,n) => Array.from(clean(s)).length<=n ? clean(s) : Array.from(clean(s)).slice(0,n-3).join("")+"...";
const days = D.days;
let best = 0,
  end = 0,
  run = 0;
days.forEach(([, count], i) => {
  run = count ? run + 1 : 0;
  if (run > best) {
    best = run;
    end = i;
  }
});
let current = run,
  last = days.length - 1;
if (!current && days[last][0] === iso(Date.now())) {
  last--;
  while (days[last - current]?.[1] > 0) current++;
}
const dateStr = (d) =>
  new Date(d + "T00:00:00Z").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
const range = (e, n) =>
  n
    ? dateStr(days[e - n + 1][0]) + " - " + dateStr(days[e][0])
    : "No active days";
const total = days.reduce((s, d) => s + d[1], 0);
const sorted = Object.entries(D.languages)
  .filter(([, v]) => v > 0)
  .sort((a, b) => b[1] - a[1]);
const entries =
  sorted.length > 6
    ? [
        ...sorted.slice(0, 5),
        ["Other", sorted.slice(5).reduce((a, b) => a + b[1], 0)],
      ]
    : sorted;
const sum = entries.reduce((a, b) => a + b[1], 0);
const portions = entries.map(([name, v], i) => ({
  name,
  i,
  n: Math.floor((v * 100) / sum),
  rest: (v * 100) % sum,
}));
const remainder = 100 - portions.reduce((a, v) => a + v.n, 0);
[...portions]
  .sort((a, b) => b.rest - a.rest)
  .slice(0, remainder)
  .forEach((p) => p.n++);
const cells = portions.flatMap((p) => Array(p.n).fill(p.i));
const img = sharp(C.photo.file).rotate(),
  meta = await img.metadata();
const [left, top, width, height] = C.photo.crop.map((v, i) =>
  Math.round(v * (i % 2 ? meta.height : meta.width)),
);
const pixels = await img
  .extract({ left, top, width, height })
  .resize(40, 40)
  .greyscale()
  .raw()
  .toBuffer();
const mask = C.photo.mask
  ? await sharp(
      Buffer.from(
        '<svg width="40" height="40" xmlns="http://www.w3.org/2000/svg"><path fill="white" d="' +
          esc(C.photo.mask) +
          '"/></svg>',
      ),
    )
      .ensureAlpha()
      .extractChannel("alpha")
      .raw()
      .toBuffer()
  : null;
if (C.photo.frames) {
  const a = await sharp(
    Buffer.from(
      '<svg width="40" height="40" xmlns="http://www.w3.org/2000/svg"><path fill="none" stroke="white" stroke-width=".95" d="' +
        esc(C.photo.frames) +
        '"/></svg>',
    ),
  )
    .ensureAlpha()
    .extractChannel("alpha")
    .raw()
    .toBuffer();
  a.forEach(
    (alpha, i) =>
      (pixels[i] = Math.round(pixels[i] + ((225 - pixels[i]) * alpha) / 255)),
  );
}
const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const glyphs = [
  "0e11111f111111",
  "1e11111e11111e",
  "0f10101010100f",
  "1e11111111111e",
  "1f10101e10101f",
  "1f10101e101010",
  "0f10101711110f",
  "1111111f111111",
  "1f04040404041f",
  "0702020212120c",
  "11121418141211",
  "1010101010101f",
  "111b1515111111",
  "11191513111111",
  "0e11111111110e",
  "1e11111e101010",
  "0e11111115120d",
  "1e11111e141211",
  "0f10100e01011e",
  "1f040404040404",
  "1111111111110e",
  "11111111110a04",
  "1111111515150a",
  "11110a040a1111",
  "11110a04040404",
  "1f01020408101f",
];
const letters = C.name.toUpperCase();
if (!/^[A-Z]{1,8}$/.test(letters))
  throw Error("Use 1 to 8 letters A-Z for name");
const pathMap = new Map(
  Object.values(logos)
    .filter((i) => i?.slug)
    .map((i) => [i.slug, i.path]),
);
const motion = `
.a,.flip,.drop,.letter,.noise,.spark,.line,.hot{transform-box:fill-box;transform-origin:center;animation:pop 12s ease-in-out infinite both}
.flip{animation-name:flip}.drop{animation-name:fall}.letter{animation-name:spell}.noise{animation-name:noise;opacity:0}.spark{animation-name:sweep;opacity:0}.hot{animation-name:heat}.line{animation-name:draw;transform-origin:top}
@keyframes pop{0%,1%,88%,100%{opacity:0;transform:scale(.35)}4%,82%{opacity:1;transform:scale(1)}}
@keyframes flip{0%,1%,88%,100%{opacity:0;transform:scaleX(0)}5%,82%{opacity:1;transform:scaleX(1)}}
@keyframes fall{0%,1%{opacity:0;transform:translateY(-36px)}4%,82%{opacity:1;transform:translateY(0)}87%,100%{opacity:0;transform:translateY(14px)}}
@keyframes noise{0%,4%{opacity:.7}9%,100%{opacity:0}}
@keyframes spell{0%,5%,89%,100%{opacity:0;transform:scale(.4)}9%,82%{opacity:1;transform:scale(1)}}
@keyframes sweep{0%,16%,26%,100%{opacity:0}21%{opacity:.65}}
@keyframes draw{0%,89%,100%{transform:scaleY(0)}14%,82%{transform:scaleY(1)}}
@keyframes heat{0%,2%,86%,100%{opacity:0}5%,80%{opacity:1}}
@media(prefers-reduced-motion:reduce){*{animation:none!important}}`;
const rows = [];
let group = [];
const groupEnd = () => {
  rows.push(group);
  group = [];
};
const preview = { dark: [], light: [] };
fs.mkdirSync("cards", { recursive: true });
for (const [theme, colors] of Object.entries(C.themes)) {
  const dark = theme === "dark";
  const [bg, border, fg, sub, empty, lo, mid, emerald, accent] = colors;
  const palette = colors.slice(4);
  const attr = (type, ms) =>
    type
      ? ' class="' + type + '" style="animation-delay:' + Math.round(ms) + 'ms"'
      : "";
  const rect = (x, y, w, h, c, r = 3, type = "", ms = 0) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"${attr(type, ms)}/>`;
  const text = (x, y, s, size = 24, c = fg, anchor = "start", max = 2000) =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${Math.min(size, Math.floor(max / (String(s).length * 0.61)))}" fill="${c}">${esc(s)}</text>`;
  const logo = (key, x, y, size, c) =>
    `<g transform="translate(${x} ${y}) scale(${size / 24})" fill="${c}">${pathMap.has(key) ? '<path d="' + pathMap.get(key) + '"/>' : '<g stroke="currentColor" color="' + c + '" stroke-width="2" stroke-linejoin="round" fill="none">' + (key === "linkedin" ? '<rect x="2" y="2" width="20" height="20" rx="3"/><path d="M7 10v8M7 6v2m4 2v8m0-5q6-7 6 1v4"/>' : key === "mail" ? '<rect x="1" y="4" width="22" height="16" rx="2"/><path d="m1 5 11 9L23 5"/>' : '<path d="M12 2 2 7v10l10 5 10-5V7ZM2 7l10 5 10-5m-10 5v10"/>') + "</g>"}</g>`;
  const title = (s, w = 1280, info = "") =>
    list(4, (i) =>
      rect(
        32 + (i % 2) * 12,
        33 + Math.floor(i / 2) * 12,
        10,
        10,
        palette[[4, 3, 2, 4][i]],
        2,
        "a",
        i * 70,
      ),
    ) +
    text(70, 55, s, 30) +
    text(w - 32, 53, info, 19, sub, "end");
  async function card(id, w, h, body, alt, link = "") {
    const chars = Array.from(
      new Set(
        [...body.matchAll(/<text[^>]*>(.*?)<\/text>/g)]
          .map((m) => m[1])
          .join("") + " &<>",
      ),
    )
      .sort()
      .join("");
    const embedded = (
      await subset(font, chars, { targetFormat: "woff2" })
    ).toString("base64");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img"><title>${esc(alt)}</title><style>@font-face{font-family:JB;src:url(data:font/woff2;base64,${embedded}) format('woff2')}text{font-family:JB,'DejaVu Sans Mono',monospace}${motion}</style><rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="24" fill="${bg}" stroke="${border}" stroke-width="2"/>${body}</svg>`;
    fs.writeFileSync("cards/" + id + "-" + theme + ".svg", svg);
    preview[theme].push({ id, svg });
    if (dark) group.push({ id, w, alt, link });
  }
  const {face,sweep,languages:swatches} = C.art[theme];
  let b = list(1600, (i) => {
    const x = i % 40,
      y = (i / 40) | 0,
      v = pixels[i];
    return rect(
      37 + x * 8.65,
      37 + y * 8.65,
      7.52,
      7.52,
      (mask ? mask[i] < 115 : v > 240)
        ? empty
        : face[[22, 47, 79, 110, 138, 162].filter((t) => v > t).length],
      1.55,
      "a",
      x * 13 + y * 11 + rand(i) * 200,
    );
  });
  const cols = letters.length * 6 - 1,
    step = Math.min(22, Math.floor(788 / cols)),
    ox = 440;
  b +=
    text(ox, 62, "@" + C.username, 23, accent) +
    text(1237, 62, C.fullName, 23, sub, "end");
  b += list(cols * 7, (i) => {
    const x = i % cols,
      y = (i / cols) | 0,
      k = glyphs[alphabet.indexOf(letters[(x / 6) | 0])],
      lit =
        x % 6 < 5 && parseInt(k.slice(y * 2, y * 2 + 2), 16) & (16 >> (x % 6)),
      r = rand(i + 94);
    const dot = (c, cl = "", d = 0) =>
      rect(ox + x * step, 91 + y * step, step - 3, step - 3, c, 3, cl, d);
    return (
      dot(empty) +
      (r > 0.47 ? dot(palette[1 + ((i * 7) % 4)], "noise", x * 20) : "") +
      (lit
        ? dot(y < 4 ? accent : emerald, "letter", x * 27) +
          dot(sweep, "spark", x * 45)
        : "")
    );
  });
  b +=
    text(ox, 310, C.role, 36, fg, "start", 775) +
    text(ox, 361, C.location, 25, sub);
  await card(
    "header",
    1280,
    420,
    b,
    C.fullName + " · " + C.role + " · " + C.location,
  );
  if (dark) groupEnd();
  b = title("Recent commits",1280,"DEFAULT BRANCHES / "+C.timeZone);
  if(D.log.length>1) b+=rect(48,106,4,(D.log.length-1)*74,mid,2,"line");
  if(!D.log.length) b+=text(34,123,"No matching public commits yet",23,sub);
  D.log.forEach((entry,i)=>{
    const y=117+74*i;
    b+="<g"+attr("a",i*260)+">"+
      rect(40,y-18,20,20,i?emerald:accent,4)+
      text(82,y,entry.oid.slice(0,7),22,accent)+
      text(204,y,clip(entry.message,63)||"(empty message)",23,fg,"start",851)+
      text(204,y+29,clip(entry.repo+" / "+entry.branch,70),19,sub)+
      text(1245,y,localDate(entry.date),22,sub,"end")+"</g>";
  });
  await card("about",1280,100+74*Math.max(1,D.log.length),b,
    "Recent commits. "+D.log.map(e=>[e.oid.slice(0,7),e.repo,clip(e.message,90),localDate(e.date)].join(" ")).join(". "),
    "https://github.com/"+C.username+"?tab=overview");
  if (dark) groupEnd();
  b = title("Tools & technologies", 1280, "BUILDING + LEARNING");
  C.stack.forEach(([name, key], i) => {
    const x = 28 + (i % 8) * 154,
      y = 83 + Math.floor(i / 8) * 136;
    b +=
      "<g" +
      attr("flip", i * 95) +
      ">" +
      rect(x, y, 144, 126, empty, 14) +
      logo(key, x + 49, y + 18, 46, accent) +
      text(x + 72, y + 102, name, 20, fg, "middle", 135) +
      "</g>";
  });
  await card(
    "stack",
    1280,
    100 + 136 * Math.ceil(C.stack.length / 8),
    b,
    C.stack.map((i) => i[0]).join(", "),
  );
  if (dark) groupEnd();
  const stats = [
    ["Commits", D.commits],
    ["PRs", D.prs],
    ["Issues", D.issues],
    ["Stars", D.stars],
    ["Repos", D.repos],
  ];
  const peak = Math.max(1, ...stats.map((i) => i[1]));
  b = title("GitHub stats", 630, D.followers + " followers");
  stats.forEach(([name, value], i) => {
    const x = 82 + 116 * i,
      n = value
        ? Math.max(1, Math.round((10 * Math.log1p(value)) / Math.log1p(peak)))
        : 0;
    b += list(40, (j) => {
      const row = (j / 4) | 0;
      return rect(
        x - 36 + 19 * (j % 4),
        302 - row * 19,
        16,
        16,
        row < n ? palette[Math.min(4, 2 + Math.floor((row * 3) / n))] : empty,
        3,
        row < n ? "drop" : "",
        i * 120 + row * 95 + (j % 4) * 32,
      );
    });
    b +=
      text(x, 302 - n * 19, value, 26, fg, "middle", 108) +
      text(x, 356, name, 21, sub, "middle");
  });
  b += text(
    315,
    401,
    "Activity: year  /  Stars & repos: total",
    19,
    sub,
    "middle",
  );
  await card(
    "stats",
    630,
    430,
    b,
    ("Public GitHub") +
      " · " +
      stats.map((s) => s.join(" ")).join(", ") +
      ", followers " +
      D.followers,
  );
  b =
    title("Languages", 630, "BY BYTES") +
    list(100, (i) =>
      rect(
        32 + (i % 10) * 26,
        100 + ((i / 10) | 0) * 26,
        22,
        22,
        swatches[cells[i]] || empty,
        4,
        "a",
        i * 17,
      ),
    );
  portions.forEach(({ name, n, i }) => {
    const y = 131 + i * 43;
    b +=
      rect(316, y - 18, 17, 17, swatches[i], 3, "a", i * 160) +
      text(346, y, name, 21, fg, "start", 180) +
      text(598, y, n + "%", 22, sub, "end");
  });
  b += text(
    315,
    401,
    sum ? "1 square = 1% of public code" : "No language data",
    20,
    sub,
    "middle",
  );
  await card(
    "languages",
    630,
    430,
    b,
    ("Public code") +
      " " +
      portions.map((p) => p.name + " " + p.n + "%").join(", "),
  );
  if (dark) groupEnd();
  b = title(
    "Contribution streak",
    1280,
    days[0][0] + " / " + days.at(-1)[0],
  );
  const offset = new Date(days[0][0]).getUTCDay();
  let monthX = -100;
  days.forEach(([date, v], i) => {
    const week = ((i + offset) / 7) | 0,
      x = 32 + 16 * week,
      y = 124 + ((offset + i) % 7) * 16;
    if (date.endsWith("-01") && x - monthX > 48 && week < 51) {
      b += text(x, 105, dateStr(date).split(" ")[0], 17, sub);
      monthX = x;
    }
    const streak = i > end - best && i <= end;
    b += rect(
      x,
      y,
      13,
      13,
      v ? palette[v < 3 ? 1 : v < 6 ? 2 : 3] : empty,
      2,
      "a",
      week * 21 + (i % 7) * 32,
    );
    if (streak)
      b += rect(
        x,
        y,
        13,
        13,
        accent,
        2,
        "hot",
        1190 + (i - end + best) * Math.min(65, 750 / best),
      );
  });
  b +=
    text(32, 284, days[0][0] + " / " + days.at(-1)[0], 19, sub) +
    rect(639, 267, 15, 15, accent, 3) +
    text(666, 282, "Longest streak", 19, sub);
  b += rect(906, 83, 2, 213, border);
  [
    ["Contributions", total, ""],
    ["Current", current, range(last, current)],
    ["Longest", best, range(end, best)],
  ].forEach(([k, n, d], i) => {
    const y = 106 + i * 77;
    b +=
      text(936, y, k, 22, fg) +
      text(1243, y, n + (i ? "d" : ""), 25, accent, "end") +
      text(936, y + 26, d, 18, sub);
  });
  await card(
    "streak",
    1280,
    328,
    b,
    ("Past year") +
      " · " +
      total +
      " contributions, current streak " +
      current +
      " days, longest " +
      best +
      " days " +
      range(end, best),
  );
  if (dark) groupEnd();
  await card(
    "projects",
    1280,
    86,
    title("Recently pushed projects", 1280, D.projects.length?"OPEN A REPOSITORY":"NO PUBLIC PROJECTS"),
    "Recently pushed projects",
  );
  if (dark) groupEnd();
  for (const [i,p] of D.projects.entries()) {
    const desc=clean(p.description)||"Last push on "+localDate(p.pushedAt);
    const lines=[];
    let rest=desc;
    while(rest && lines.length<3){
      if(lines.length===2 || Array.from(rest).length<=40){lines.push(clip(rest,40));break;}
      const head=Array.from(rest).slice(0,40).join("");
      const cut=head.lastIndexOf(" ")>16?head.lastIndexOf(" "):head.length;
      lines.push(rest.slice(0,cut));
      rest=rest.slice(cut).trim();
    }
    b=rect(30,34,20,20,accent,4,"a",0)+text(67,55,clip(p.name,32),29,fg,"start",450)+
      text(600,53,p.stars+" stars",18,accent,"end",100);
    b+=list(15,j=>rect(30+j*13,79,10,5,j<6?mid:empty,1,"a",j*80));
    lines.forEach((line,j)=>b+="<g"+attr("a",230+j*140)+">"+text(30,124+j*30,line,22,sub,"start",568)+"</g>");
    b+=rect(30,220,16,16,accent,8)+text(58,236,clip(p.language||"No language",14),21,fg,"start",160);
    let start=231;
    for(const topic of p.topics){
      const tag=clip(topic,19), size=tag.length*12+26;
      if(start+size>606) break;
      b+="<g"+attr("flip",600)+">"+rect(start,207,size,40,empty,7)+text(start+size/2,234,tag,19,fg,"middle")+"</g>";
      start+=size+10;
    }
    await card("project-"+(i+1),630,274,b,p.name+" · "+clip(desc,120)+" · "+p.stars+" stars","https://github.com/"+C.username+"/"+p.name);
    if(dark && (i%2 || i===D.projects.length-1)) groupEnd();
  }
  for (const [i, [name, key, url]] of C.links.entries()) {
    b =
      "<g" +
      attr("flip", i * 160) +
      ">" +
      logo(key, 35, 27, 36, accent) +
      text(92, 55, name, 26, fg) +
      rect(264, 39, 12, 12, emerald, 2) +
      "</g>";
    await card("link-" + (i + 1), 300, 90, b, name, url);
  }
  if (dark) groupEnd();
  b =
    text(34, 52, "$ git push origin main", 25, fg) +
    "<g" +
    attr("a", 1750) +
    ">" +
    text(1244, 52, "Calendar through "+days.at(-1)[0], 23, accent, "end") +
    "</g>" +
    list(64, (i) =>
      rect(
        34 + 19 * i,
        79,
        15,
        15,
        palette[i % 8 === 0 ? 3 : 4],
        2,
        "a",
        i * 25,
      ),
    );
  await card(
    "footer",
    1280,
    125,
    b,
    "Calendar through "+days.at(-1)[0],
  );
  if (dark) groupEnd();
}
const picture = ({ id, w, alt, link }) => {
  const img =
    '<picture><source media="(prefers-color-scheme: dark)" srcset="./profile/cards/' +
    id +
    '-dark.svg"><source media="(prefers-color-scheme: light)" srcset="./profile/cards/' +
    id +
    '-light.svg"><img width="' +
    (w === 1280 ? 100 : w === 630 ? 49 : 23) +
    '%" src="./profile/cards/' +
    id +
    '-dark.svg" alt="' +
    esc(alt) +
    '"></picture>';
  return link ? '<a href="' + esc(link) + '">' + img + "</a>" : img;
};
fs.writeFileSync(
  "../README.md",
  "<!-- Generated by profile/render.mjs. Edit profile/config.json. -->\n\n" +
    rows
      .map(
        (row) =>
          '<p align="center">\n' + row.map(picture).join("\n") + "\n</p>",
      )
      .join("\n\n") +
    "\n",
);
console.log(
  "Rendered " +
    preview.dark.length * 2 +
    " cards. " +
    "GitHub data",
);

const section = (theme) =>
  '<section id="' +
  theme +
  '"><nav>' +
  theme.toUpperCase() +
  ' / <a href="#' +
  (theme === "dark" ? "light" : "dark") +
  '">Switch theme</a></nav>' +
  rows
    .map(
      (row) =>
        '<div style="grid-template-columns:repeat(' +
        row.length +
        ',1fr)">' +
        row
          .map(({ id, alt, link }) => {
            const svg = preview[theme].find((s) => s.id === id).svg;
            const img =
              '<img alt="' +
              esc(alt) +
              '" src="data:image/svg+xml;base64,' +
              Buffer.from(svg).toString("base64") +
              '">';
            return link ? '<a href="' + esc(link) + '">' + img + "</a>" : img;
          })
          .join("") +
        "</div>",
    )
    .join("") +
  "</section>";
fs.writeFileSync(
  "../preview.html",
  '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' +
    esc(C.fullName) +
    " | GitHub profile preview</title><style>body{margin:0;background:#0d1117;color:white;font:14px monospace}section{padding:24px 2% 48px}#light{background:#fff;color:#24292f}a{color:inherit;min-width:0}nav,div{max-width:894px;margin:0 auto 14px}div{display:grid;gap:1.5%}img{display:block;width:100%}</style>" +
    section("dark") +
    section("light") +
    "</html>",
);
