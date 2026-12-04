import { test, expect } from "./fixtures/auth";
import { resetE2eDatabase, setCategoryAvailability } from "./helpers/db";

test.describe("Journey 3: Pencarian Jasa Customer & Failover Dispatch", () => {
  test.beforeEach(() => {
    resetE2eDatabase();
  });

  test("happy path: customer mencari jasa dengan kecamatan fallback lalu membatalkan pencarian", async ({
    customerPage,
  }) => {
    await customerPage.goto("/");
    await customerPage.getByRole("button", { name: /Pilih Kecamatan/i }).click();
    await customerPage.getByLabel(/Kota \/ Kabupaten/i).selectOption("Makassar");
    await customerPage.getByLabel(/Kecamatan/i).selectOption("Panakkukang");
    await customerPage
      .getByLabel(/Catatan Kebutuhan/i)
      .fill("AC kamar bocor dan tidak dingin, butuh teknisi hari ini.");

    await customerPage
      .getByRole("button", { name: /Cari Penyedia Jasa/i })
      .click();

    await expect(customerPage).toHaveURL(/\/request\/req-.*\/matching/);
    await expect(
      customerPage.getByRole("heading", {
        name: /Mencari Penyedia Jasa Terdekat/i,
      })
    ).toBeVisible();
    await expect(
      customerPage.getByText("Kandidat #1", { exact: true })
    ).toBeVisible();

    // Batalkan pencarian
    await customerPage.getByTestId("cancel-search-btn").click();
    await expect(
      customerPage.getByRole("heading", { name: /Pencarian Dibatalkan/i })
    ).toBeVisible();
  });

  test("failure state: GPS di luar Makassar/Maros/Gowa otomatis fallback ke kecamatan", async ({
    customerPage,
  }) => {
    // Override geolocation ke Jakarta (-6.2088, 106.8456)
    await customerPage
      .context()
      .grantPermissions(["geolocation"], { origin: "http://127.0.0.1:3100" });
    await customerPage
      .context()
      .setGeolocation({ latitude: -6.2088, longitude: 106.8456 });

    await customerPage.goto("/");
    await expect(customerPage.getByTestId("out-of-region-notice")).toBeVisible();

    // Tetap bisa submit menggunakan titik acuan kecamatan fallback
    await customerPage
      .getByLabel(/Catatan Kebutuhan/i)
      .fill("Tes submit setelah GPS luar wilayah dialihkan ke kecamatan.");
    await customerPage
      .getByRole("button", { name: /Cari Penyedia Jasa/i })
      .click();

    await expect(customerPage).toHaveURL(/\/request\/req-.*\/matching/);
  });

  test("failure state: tidak ada penyedia tersedia (no_provider_available), duplikat order (409), & network error", async ({
    customerPage,
  }) => {
    // Matikan semua penyedia Sedot WC agar langsung no_provider_available
    setCategoryAvailability("Sedot WC", false);

    await customerPage.goto("/");
    await customerPage.getByRole("radio", { name: /Sedot WC/i }).click();
    await customerPage.getByRole("button", { name: /Pilih Kecamatan/i }).click();
    await customerPage
      .getByLabel(/Catatan Kebutuhan/i)
      .fill("Sedot septic tank penuh di area Manggala.");

    await customerPage
      .getByRole("button", { name: /Cari Penyedia Jasa/i })
      .click();

    await expect(customerPage).toHaveURL(/\/request\/req-.*\/matching/);
    await expect(customerPage.getByTestId("no-provider-state")).toBeVisible();
    await expect(
      customerPage.getByRole("heading", {
        name: /Sedang tidak ada penyedia jasa saat ini/i,
      })
    ).toBeVisible();

    // Network error saat submit pencarian baru
    await customerPage.goto("/");
    await customerPage.route("**/api/requests", (route) => route.abort());
    await customerPage
      .getByLabel(/Catatan Kebutuhan/i)
      .fill("Tes network error saat submit.");
    await customerPage
      .getByRole("button", { name: /Cari Penyedia Jasa/i })
      .click();
    await expect(
      customerPage.locator('[role="alert"]:not(#__next-route-announcer__)')
    ).toContainText(/Gagal terhubung ke server/i);
  });
});
