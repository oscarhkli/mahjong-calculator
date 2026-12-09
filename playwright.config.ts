import { defineConfig, devices } from '@playwright/test';

const baseURL = process.env['JOURNEY_BASE_URL'];
if (baseURL === undefined || baseURL === '') {
  throw new Error(
    'Set JOURNEY_BASE_URL to the site under test, ending in a slash, such as http://localhost:62001/en/'
  );
}

export default defineConfig({
  testDir: 'e2e',
  use: { baseURL },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
