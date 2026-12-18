/* global __dirname, __filename */
// Alternate Metro entries. Never modify production files or require a signed-in account.
const fs = require("node:fs"),
  path = require("node:path"),
  cp = require("node:child_process");
const http = require("node:http");
const { Buffer } = require("node:buffer");
process.chdir(path.join(__dirname, ".."));
const base = "78d84cbda47831756cb4623595ff470eeae2ffb1";
fs.mkdirSync(path.join(__dirname, "node_modules"), { recursive: true });
const runtime = fs.mkdtempSync(path.join(__dirname, "node_modules/review-"));
const { dawn, dusk } = require("tsx/cjs/api").require(
  "../src/competition/art.ts",
  __filename,
);
const references = {
  location: "auth-onboarding/Y83ppM",
  specialization: "auth-onboarding/Ac1v2",
  intro: "auth-onboarding/yCQ3g",
  world: "auth-onboarding/fRaRs",
  map: "world-map-adventure/ruNT7",
  confirmed: "m2-discovery/lnrdU",
  pending: "m2-discovery/hCP0s",
  clock: "m2-discovery/AMN0z",
  rejected: "m2-discovery/XnEFS",
  notifications: "settings-account/nrsE0",
  profile: "profile-cosmetics/S97fui",
  guild: "guilds-competition/R7dPv",
  goal: "goals-rewards/qRVG7",
};
const art = {
  ...Object.fromEntries(
    Object.entries(references).map(([k, v]) => [
      "ref-" + k,
      "../../design/exports/" + v + ".png",
    ]),
  ),
  pixel: "assets/fonts/PixelifySans-SemiBold.ttf",
  nunito:
    "node_modules/@expo-google-fonts/nunito/600SemiBold/Nunito_600SemiBold.ttf",
  fog: "assets/onboarding/intro-fog.png",
  map: "assets/ui/map-style-pixel.png",
  avatar: "assets/ui/char-default.png",
  dawn,
  dusk,
};
const host = "127.0.0.1",
  port = 8260;
const deps =
  /^(expo-router|expo-location|.*\/(AuthSession|AccountContext|WalkSession|SyncProvider|useIdlePosition|useStoredAdventure|MapStyle|TerritoryProfileProvider|SpecializationProvider|EconomyProvider|GuildProvider|SocialProvider|PushProvider|useSeason|useOnline|locationExplained|specialization\/storage|competition\/api|\.\/api))$/;
function build(version) {
  const root = path.join(runtime, version);
  fs.mkdirSync(root, { recursive: true });
  if (version === "original") {
    const archive = cp.execFileSync("git", ["archive", base, "src"], {
      maxBuffer: 64000000,
    });
    cp.execFileSync("tar", ["-x", "-C", root], { input: archive });
  } else {
    fs.cpSync("src", root + "/src", { recursive: true });
    // The shared gallery entry uses the original snapshot's screen paths.
    fs.writeFileSync(root + "/src/MapHome.tsx", 'export { default } from "./map/MapHome";\n');
    fs.writeFileSync(root + "/src/AdventureResult.tsx", 'export { AdventureResultView } from "./adventure/AdventureResult";\n');
    fs.writeFileSync(root + "/src/adventureResult.ts", 'export { resultModel } from "./adventure/adventureResultModel";\n');
  }
  fs.cpSync("assets", root + "/assets", { recursive: true });
  for (const name of ["entry", "fixtures"])
    fs.copyFileSync(
      __dirname + "/" + name + ".tsx.template",
      root + "/" + name + ".tsx",
    );
  // Resolve only data, permissions and navigation at the test boundary.
  for (const file of fs.readdirSync(root + "/src", { recursive: true })) {
    if (!/\.tsx?$/.test(file)) continue;
    const dest = path.join(root, "src", file);
    const target = path
      .relative(path.dirname(dest), root + "/fixtures")
      .split(path.sep)
      .join("/");
    const code = fs
      .readFileSync(dest, "utf8")
      .replace(/from "([^"]+)"/g, (match, id) =>
        deps.test(id) || (file === "competition/Frontier.tsx" && id === "./api")
          ? 'from "' + target + '"'
          : match,
      );
    fs.writeFileSync(dest, code);
  }
  const provider = fs.readFileSync("src/social/SocialProvider.tsx", "utf8");
  fs.appendFileSync(
    root + "/fixtures.tsx",
    "\n" + provider.slice(provider.indexOf("export function useLoad")),
  );
}
for (const v of ["original", "updated"]) build(v);
const metro = cp.spawn(
  process.execPath,
  [
    "node_modules/expo/bin/cli",
    "start",
    "--localhost",
    "--port",
    String(port + 1),
    "--max-workers",
    "2",
  ],
  {
    stdio: ["ignore", "inherit", "inherit"],
    env: { ...process.env, EXPO_OFFLINE: "1", EXPO_NO_DOTENV: "1" },
  },
);
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://" + host);
  if (u.pathname.startsWith("/art/")) {
    const key = u.pathname.slice(5);
    if (!Object.hasOwn(art, key)) {
      res.writeHead(404);
      return res.end();
    }
    res.setHeader(
      "Content-Type",
      art[key].endsWith(".ttf") ? "font/ttf" : "image/png",
    );
    if (art[key].startsWith("data:"))
      return res.end(Buffer.from(art[key].split(",")[1], "base64"));
    return fs.createReadStream(art[key]).pipe(res);
  }
  if (u.pathname === "/") {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    return res.end(fs.readFileSync(__dirname + "/index.html"));
  }
  if (u.pathname === "/screen" || u.pathname === "/summit") {
    const v = u.searchParams.get("v") === "original" ? "original" : "updated";
    const bundle =
      u.pathname === "/summit"
        ? "m8/gallery"
        : `ux-gallery/node_modules/${path.basename(runtime)}/${v}/entry`;
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    return res.end(
      `<!doctype html><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#16243e}#root{height:100dvh;display:flex;flex-direction:column}img,[style*="background-image: url"]{image-rendering:pixelated}*{scrollbar-width:none}</style><div id="root"></div><script src="/${bundle}.bundle?platform=web&dev=true&hot=false&lazy=false"></script>`,
    );
  }
  const upstream = http.get(
    { host, port: port + 1, path: req.url },
    (reply) => {
      res.writeHead(reply.statusCode, reply.headers);
      reply.pipe(res);
    },
  );
  upstream.on("error", () => {
    res.writeHead(503);
    res.end("Metro starting");
  });
});
server.listen(port, host, () =>
  console.log("Gallery http://127.0.0.1:" + port),
);
metro.on("exit", () => server.close());
for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => metro.kill());
process.on("exit", () => {
  metro.kill();
  fs.rmSync(runtime, { recursive: true, force: true });
});
