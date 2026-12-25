import { execFileSync } from "node:child_process";
import { defineConfig } from "@playwright/test";
const local = JSON.parse(
  execFileSync("npx", ["--yes", "supabase@2.122.1", "status", "-o", "json"], {
    // SUPABASE_WORKDIR points at an isolated copy of supabase/ (unique project ID and ports) for concurrent agents.
    cwd: process.env.SUPABASE_WORKDIR ?? __dirname + "/../..",
    encoding: "utf8",
  }),
);
process.env.EXPO_PUBLIC_SUPABASE_URL = local.API_URL;
process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = local.PUBLISHABLE_KEY;
// Test-only: lets specs revoke sessions on the local backend. Not an EXPO_PUBLIC_ name, so never bundled.
process.env.SUPABASE_SERVICE_ROLE_KEY = local.SERVICE_ROLE_KEY;
process.env.MAILPIT_URL = local.MAILPIT_URL;
// WEB_PORT lets agents with their own stacks run browser cases at the same time.
const port = process.env.WEB_PORT ?? "8093";
export default defineConfig({
  testDir: "./ui",
  workers: 1,
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    viewport: { width: 390, height: 844 },
    // A failed browser case keeps a trace (network, console, DOM per step); CI uploads it.
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `npx expo start --web --port ${port}`,
    url: `http://127.0.0.1:${port}`,
    timeout: 120000,
    reuseExistingServer: false,
  },
});
