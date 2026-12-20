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
const server = createServer((req, res) => {
  const path = req.url.split("?")[0];
  const file = files.get(path);
  if (path === "/api/usage") {
    res.setHeader("Content-Type", "application/json");
    return res.end(usage);
  }
  if (!file) return res.writeHead(404).end("Not found");
  res.setHeader("Content-Type", types[file.split(".")[1]] + "; charset=utf-8");
  res.end(read("./public/" + file));
});

const host = "127.0.0.1";
server.once("listening", () => {
  console.log("Open http://" + host + ":" + server.address().port);
});
server.once("error", (error) => {
  if (error.code === "EADDRINUSE" && !process.env.PORT) {
    console.warn("Port 3000 is busy. Selecting an available port.");
    server.listen(0, host);
    return;
  }
  console.error("Could not start Service Pulse:", error.message);
  process.exitCode = 1;
});
server.listen(port, host);
