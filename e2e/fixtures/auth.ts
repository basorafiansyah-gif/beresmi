/* eslint-disable react-hooks/rules-of-hooks */
import fs from "node:fs";
import path from "node:path";
import {
  test as base,
  expect,
  type Browser,
  type BrowserContext,
  type Page,
} from "@playwright/test";

const AUTH_DIR = path.resolve(process.cwd(), "e2e", ".auth");

// 1x1 transparent PNG to avoid external OpenStreetMap tile flakiness in CI/local
const TRANSPARENT_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
  "base64"
);

export async function stubExternalMapTiles(context: BrowserContext): Promise<void> {
  await context.route("https://*.tile.openstreetmap.org/**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "image/png",
      body: TRANSPARENT_PNG,
    });
  });
}

async function getOrCreateStorageState(
  browser: Browser,
  baseURL: string | undefined,
  email: string,
  password: string,
  cacheKey: string
): Promise<string> {
  if (!fs.existsSync(AUTH_DIR)) {
    fs.mkdirSync(AUTH_DIR, { recursive: true });
  }
  const stateFile = path.join(AUTH_DIR, `${cacheKey}.json`);
  if (fs.existsSync(stateFile)) {
    return stateFile;
  }

  const context = await browser.newContext({ baseURL });
  const res = await context.request.post("/api/auth/login", {
    data: { email, password },
  });
  expect(res.ok()).toBeTruthy();
  await context.storageState({ path: stateFile });
  await context.close();
  return stateFile;
}

export interface AuthFixtures {
  customerPage: Page;
  customer2Page: Page;
  provider1Page: Page;
  provider2Page: Page;
  adminPage: Page;
}

export const test = base.extend<AuthFixtures>({
  customerPage: async ({ browser, baseURL }, use) => {
    const state = await getOrCreateStorageState(
      browser,
      baseURL,
      "customer@beresmi.id",
      "Customer123!",
      "customer1"
    );
    const ctx = await browser.newContext({ baseURL, storageState: state });
    await stubExternalMapTiles(ctx);
    const page = await ctx.newPage();
    await use(page);
    await ctx.close();
  },

  customer2Page: async ({ browser, baseURL }, use) => {
    const state = await getOrCreateStorageState(
      browser,
      baseURL,
      "rina@beresmi.id",
      "Customer123!",
      "customer2"
    );
    const ctx = await browser.newContext({ baseURL, storageState: state });
    await stubExternalMapTiles(ctx);
    const page = await ctx.newPage();
    await use(page);
    await ctx.close();
  },

  provider1Page: async ({ browser, baseURL }, use) => {
    const state = await getOrCreateStorageState(
      browser,
      baseURL,
      "ac1@beresmi.id",
      "Provider123!",
      "provider1"
    );
    const ctx = await browser.newContext({ baseURL, storageState: state });
    await stubExternalMapTiles(ctx);
    const page = await ctx.newPage();
    await use(page);
    await ctx.close();
  },

  provider2Page: async ({ browser, baseURL }, use) => {
    const state = await getOrCreateStorageState(
      browser,
      baseURL,
      "ac2@beresmi.id",
      "Provider123!",
      "provider2"
    );
    const ctx = await browser.newContext({ baseURL, storageState: state });
    await stubExternalMapTiles(ctx);
    const page = await ctx.newPage();
    await use(page);
    await ctx.close();
  },

  adminPage: async ({ browser, baseURL }, use) => {
    const state = await getOrCreateStorageState(
      browser,
      baseURL,
      "admin@beresmi.id",
      "AdminBeresmi123!",
      "admin"
    );
    const ctx = await browser.newContext({ baseURL, storageState: state });
    await stubExternalMapTiles(ctx);
    const page = await ctx.newPage();
    await use(page);
    await ctx.close();
  },
});

export { expect };
