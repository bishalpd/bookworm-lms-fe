import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  fullyParallel: false,
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:3100",
    ...devices["Desktop Chrome"],
    channel: process.env.PLAYWRIGHT_CHANNEL,
    viewport: { width: 1440, height: 810 },
    screenshot: "only-on-failure",
  },
  webServer: [
    {
      command: "node tests/fixtures/backend.mjs",
      url: "http://127.0.0.1:8101/health",
      reuseExistingServer: false,
    },
    {
      command: "npm run dev -- --port 3100",
      url: "http://127.0.0.1:3100",
      reuseExistingServer: false,
      env: {
        BOOKWORM_TEST_SERVER: "1",
        BOOKWORM_DATA_MODE:
          process.env.BOOKWORM_E2E_LIVE === "1" ? "live" : "mock",
        BACKEND_API_URL: "http://127.0.0.1:8101",
      },
    },
  ],
  reporter: [["list"], ["html", { open: "never" }]],
});
