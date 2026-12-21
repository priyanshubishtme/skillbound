import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  use: {
    channel: "msedge",
    baseURL: "http://127.0.0.1:3088",
  },
  webServer: {
    command: "npm run start -- -p 3088",
    url: "http://127.0.0.1:3088",
    reuseExistingServer: true,
  },
});
