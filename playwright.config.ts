import { defineConfig, devices } from '@playwright/test';
import * as dotenv from 'dotenv';

dotenv.config();

const ENV = process.env.ENV || 'staging';
const normalizeUrl = (value: string | undefined, fallback: string) => (value || fallback).replace(/\/+$/, '');

const desktopBaseURLs: Record<string, string> = {
  staging: normalizeUrl(process.env.DESKTOP_STAGING_HOME_PAGE_URL, 'https://beta.klwines.com'),
  prod: normalizeUrl(process.env.DESKTOP_PRODUCTION_HOME_PAGE_URL, 'https://www.klwines.com')
};

const mobileBaseURLs: Record<string, string> = {
  staging: normalizeUrl(process.env.MOBILE_STAGING_HOME_PAGE_URL, 'https://m-beta.klwines.com'),
  prod: normalizeUrl(process.env.MOBILE_PRODUCTION_HOME_PAGE_URL, 'https://m.klwines.com')
};

export default defineConfig({
  testDir: './tests',
  timeout: 60_000,
  retries: process.env.CI ? 2 : 0,
  reporter: [['html'], ['list']],
  workers: process.env.CI ? 2 : undefined, // Limit workers in CI to avoid too many parallel account creations
  use: {
    baseURL: desktopBaseURLs[ENV],
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure'
  },
  projects: [
    {
      name: 'desktop-chrome',
      use: { ...devices['Desktop Chrome'] }
    },
    {
      name: 'mobile-safari',
      use: {
        ...devices['iPhone 14'],
        browserName: 'webkit',
        baseURL: mobileBaseURLs[ENV]
      }
    }
  ]
});