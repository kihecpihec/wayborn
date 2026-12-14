// Run from prototype/map. Expo serves the alternate entry bundle and its assets.
const { spawn } = require("node:child_process");
const http = require("node:http");
const host = "127.0.0.1";
const cli = spawn(
  process.execPath,
  ["node_modules/expo/bin/cli", "start", "--localhost", "--port", "8189", "--max-workers", "2"],
  { stdio: "inherit", env: { ...process.env, EXPO_OFFLINE: "1", EXPO_NO_DOTENV: "1" } },
);
const server = http.createServer((req, res) => {
  if (req.url.split("?")[0] !== "/") {
    const upstream = http.get({ host, port: 8189, path: req.url }, (reply) => {
      res.writeHead(reply.statusCode, reply.headers);
      reply.pipe(res);
    });
    upstream.on("error", () => {
      res.writeHead(503);
      res.end("Metro is starting. Reload in a moment.");
    });
    return;
  }
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.end(`<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><title>Weekly Frontier · Wayborn M8</title>
<style>body{margin:0}#root{height:100dvh;display:flex;flex-direction:column}*{scrollbar-width:none}[style*="backdrop-filter"]{border-radius:inherit}img,[style*="background-image: url"]{image-rendering:pixelated}</style>
<div id="root"></div><script src="/m8/gallery.bundle?platform=web&dev=true&hot=false&lazy=false"></script>`);
});
cli.on("exit", (code) => {
  server.close();
  process.exitCode = code ?? 0;
});
process.on("exit", () => cli.kill());
server.listen(8188, host, () => console.log("http://127.0.0.1:8188"));
server.on("upgrade", (req, socket, head) => {
  const remote = require("node:net").connect(8189, host, () => {
    remote.write("GET " + req.url + " HTTP/1.1\r\n");
    for (const [key, value] of Object.entries(req.headers)) remote.write(key + ": " + value + "\r\n");
    remote.write("\r\n");
    remote.write(head);
    remote.pipe(socket).pipe(remote);
  });
  remote.on("error", () => socket.destroy());
  socket.on("error", () => remote.destroy());
});
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => cli.kill(signal));
