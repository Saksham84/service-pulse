import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { clean } from "./public/data.js";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const usage = JSON.stringify(clean(JSON.parse(read("./service-usage.json"))));
const files = new Map([
  ["/", "index.html"],
  ["/app.js", "app.js"],
  ["/data.js", "data.js"],
  ["/style.css", "style.css"],
]);
const types = { html: "text/html", css: "text/css", js: "text/javascript" };
const port = Number(process.env.PORT || 3000);
createServer((req, res) => {
  const path = req.url.split("?")[0];
  const file = files.get(path);
  if (path === "/api/usage") {
    res.setHeader("Content-Type", "application/json");
    return res.end(usage);
  }
  if (!file) return res.writeHead(404).end("Not found");
  res.setHeader("Content-Type", types[file.split(".")[1]] + "; charset=utf-8");
  res.end(read("./public/" + file));
}).listen(port, "127.0.0.1", () =>
  console.log("Open http://127.0.0.1:" + port),
);
