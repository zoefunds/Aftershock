import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/e2e",
  workers: 1,
  fullyParallel: false,
  timeout: 45000,
  retries: 0,
  use: {
    baseURL: "http://127.0.0.1:3289",
    headless: true,
    trace: "retain-on-failure",
    viewport: { width: 1440, height: 950 },
  },
  webServer: {
    command: "pnpm exec tsx tests/e2e-server.ts",
    url: "http://127.0.0.1:3289/api/health/live",
    timeout: 90000,
    reuseExistingServer: false,
    gracefulShutdown: { signal: "SIGTERM", timeout: 10000 },
  },
});
