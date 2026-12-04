import { test, expect, stubExternalMapTiles } from "./fixtures/auth";
import { resetE2eDatabase } from "./helpers/db";

test.describe("Journey 1: Autentikasi & Guard Sesi", () => {
  test.beforeEach(async ({ context }) => {
    await stubExternalMapTiles(context);
    resetE2eDatabase();
  });

  test("happy path: register customer, logout, dan login kembali", async ({
    page,
  }) => {
    const uniqueEmail = `cust-${Date.now()}@e2e.beresmi.id`;

    await page.goto("/register");
    await page.getByLabel("Nama Lengkap").fill("Budi Santoso E2E");
    await page.getByLabel("Email").fill(uniqueEmail);
    await page.getByLabel(/Kata Sandi/).fill("BudiAman123!");
    await page.getByRole("button", { name: /Daftar Sebagai Customer/i }).click();

    await expect(page).toHaveURL("/");
    await expect(page.getByText("Budi Santoso E2E").first()).toBeVisible();

    // Logout
    await page.getByRole("button", { name: /Keluar/i }).first().click();
    await expect(page.getByRole("link", { name: "Masuk" }).first()).toBeVisible();

    // Login kembali
    await page.goto("/login");
    await page.getByLabel("Email").fill(uniqueEmail);
    await page.getByLabel("Kata Sandi").fill("BudiAman123!");
    await page.getByRole("button", { name: "Masuk" }).click();

    await expect(page).toHaveURL("/");
    await expect(page.getByText("Budi Santoso E2E").first()).toBeVisible();
  });

  test("happy path: register provider baru langsung diarahkan ke onboarding", async ({
    page,
  }) => {
    const uniqueEmail = `prov-${Date.now()}@e2e.beresmi.id`;

    await page.goto("/register");
    await page.getByRole("button", { name: /Penyedia Jasa/i }).click();
    await page.getByLabel("Nama Lengkap").fill("Teknisi Baru E2E");
    await page.getByLabel("Email").fill(uniqueEmail);
    await page.getByLabel(/Kata Sandi/).fill("TeknisiAman123!");
    await page
      .getByRole("button", { name: /Daftar & Lanjut Onboarding Mitra/i })
      .click();

    await expect(page).toHaveURL("/onboarding/provider");
    await expect(
      page.getByRole("heading", { name: /Lengkapi Profil Penyedia Jasa/i })
    ).toBeVisible();
  });

  test("failure state: password salah (401) & email duplikat (409)", async ({
    page,
  }) => {
    // Password salah
    await page.goto("/login");
    await page.getByLabel("Email").fill("customer@beresmi.id");
    await page.getByLabel("Kata Sandi").fill("SalahTotal999!");
    await page.getByRole("button", { name: "Masuk" }).click();

    await expect(
      page.locator('[role="alert"]:not(#__next-route-announcer__)')
    ).toContainText(/Email atau kata sandi salah/i);

    // Email duplikat saat register
    await page.goto("/register");
    await page.getByLabel("Nama Lengkap").fill("Duplikat User");
    await page.getByLabel("Email").fill("customer@beresmi.id");
    await page.getByLabel(/Kata Sandi/).fill("PasswordKuat123!");
    await page.getByRole("button", { name: /Daftar Sebagai Customer/i }).click();

    await expect(
      page.locator('[role="alert"]:not(#__next-route-announcer__)')
    ).toContainText(/sudah terdaftar/i);
  });

  test("failure state: akses rute privat tanpa sesi atau cookie expired redirect ke /login", async ({
    page,
    context,
  }) => {
    await page.goto("/history");
    await expect(page).toHaveURL(/\/login\?next=(%2F|\/)history/);

    // Simulasi session cookie rusak / expired
    await context.addCookies([
      {
        name: "beresin_session",
        value: "invalid.expired.token",
        domain: "127.0.0.1",
        path: "/",
      },
    ]);
    await page.goto("/provider/dashboard");
    await expect(page).toHaveURL(
      /\/login\?next=(%2F|\/)provider(%2F|\/)dashboard/
    );
  });
});
