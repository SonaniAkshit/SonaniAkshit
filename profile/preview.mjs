import { createServer } from "node:http";
import { readFileSync } from "node:fs";
const html = readFileSync(new URL("../preview.html", import.meta.url));
createServer((req, res) => {
  if (req.url !== "/") {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, {
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(html);
}).listen(4173, "127.0.0.1", () => console.log("http://127.0.0.1:4173/"));
