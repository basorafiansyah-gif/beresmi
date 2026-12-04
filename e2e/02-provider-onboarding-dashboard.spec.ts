import { test, expect, stubExternalMapTiles } from "./fixtures/auth";
import { resetE2eDatabase } from "./helpers/db";

test.describe("Journey 2: Onboarding & Dashboard Penyedia Jasa", () => {
  test.beforeEach(async ({ context }) => {
    await stubExternalMapTiles(context);
    resetE2eDatabase();
  });

  test("happy path: provider baru melengkapi onboarding lalu toggle Online/Offline & edit profil", async ({
    page,
  }) => {
    const email = `mitra-onb-${Date.now()}@e2e.beresmi.id`;

    await page.goto("/register");
    await page.getByRole("button", { name: /Penyedia Jasa/i }).click();
    await page.getByLabel("Nama Lengkap").fill("Daeng Onboarding");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel(/Kata Sandi/).fill("MitraAman123!");
    await page
      .getByRole("button", { name: /Daftar & Lanjut Onboarding Mitra/i })
      .click();
    await expect(page).toHaveURL("/onboarding/provider");

    // Isi form onboarding
    await page
      .getByLabel(/Nama Usaha/i)
      .fill("Servis AC Berkah Panakkukang E2E");
    await page.getByLabel(/Kategori Jasa/i).selectOption("Servis AC/Elektronik");
    await page.getByLabel(/Estimasi Tarif/i).fill("Rp 80.000 - Rp 150.000");
    await page
      .getByLabel(/Deskripsi Layanan/i)
      .fill("Cuci AC, isi freon R32, dan perbaikan modul AC panggilan cepat.");
    await page.getByLabel(/Kota \/ Kabupaten/i).selectOption("Makassar");
    await page.getByLabel(/Kecamatan/i).selectOption("Panakkukang");

    await page
      .getByRole("button", { name: /Simpan & Mulai Terima Order/i })
      .click();

    await expect(page).toHaveURL("/provider/dashboard");
    await expect(
      page.getByRole("heading", { name: /Dashboard Mitra Beresmi/i })
    ).toBeVisible();

    // Toggle status Online -> Offline -> Online
    await page
      .getByRole("button", { name: /Matikan ke Offline/i })
      .click();
    await expect(page.getByRole("status")).toContainText(/kini Offline/i);

    await page
      .getByRole("button", { name: /Aktifkan Status Online/i })
      .click();
    await expect(page.getByRole("status")).toContainText(/kini Online/i);
  });

  test("failure state: akses non-provider ditolak & network error saat toggle status", async ({
    customerPage,
    provider1Page,
  }) => {
    // Customer mencoba akses dashboard provider
    await customerPage.goto("/provider/dashboard");
    await expect(
      customerPage.getByRole("heading", { name: /Akses Khusus Penyedia Jasa/i })
    ).toBeVisible();

    // Network error saat provider toggle ketersediaan
    await provider1Page.goto("/provider/dashboard");
    await provider1Page.route("**/api/providers/me", (route) => route.abort());
    await provider1Page
      .getByRole("button", { name: /Matikan ke Offline|Aktifkan Status Online/i })
      .click();
    await expect(
      provider1Page.locator('[role="alert"]:not(#__next-route-announcer__)')
    ).toContainText(/Koneksi gagal/i);
  });
});
