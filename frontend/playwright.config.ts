import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  use: {
    channel: "msedge",
    ignoreHTTPSErrors: process.env.BASE_URL === "https://127.0.0.1:8449",
    baseURL: process.env.BASE_URL || "http://127.0.0.1:3088",
  },
  webServer: process.env.BASE_URL ? undefined : {
    command: "npm run start -- -p 3088",
    url: process.env.BASE_URL || "http://127.0.0.1:3088",
    reuseExistingServer: true,
  },
});

