import { test, expect, stubExternalMapTiles } from "./fixtures/auth";
import { resetE2eDatabase } from "./helpers/db";

test.describe("Journey 2: Pendaftaran Multi-Step & Persetujuan Admin Penyedia Jasa", () => {
  test.beforeEach(async ({ context }) => {
    await stubExternalMapTiles(context);
    resetE2eDatabase();
  });

  test("happy path: provider baru mengisi 4 langkah pendaftaran, menunggu verifikasi, diterima admin, lalu toggle Online/Offline", async ({
    page,
    adminPage,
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

    // Langkah 1: Identitas & Kategori
    await page
      .getByLabel(/Nama Usaha/i)
      .fill("Servis AC Berkah Panakkukang E2E");
    await page
      .getByRole("radio", { name: /Servis AC\/Elektronik/i })
      .click();
    await page.getByLabel(/Nomor WhatsApp/i).fill("0812-4100-9988");
    await page.getByLabel(/Pengalaman Kerja/i).fill("4");
    await page.getByRole("button", { name: /Lanjut ke Langkah 2/i }).click();

    // Langkah 2: Detail Layanan & Tarif
    await page.getByLabel(/Estimasi Tarif/i).fill("Rp 80.000 - Rp 150.000");
    await page
      .getByLabel(/Deskripsi Layanan/i)
      .fill("Cuci AC, isi freon R32, dan perbaikan modul AC panggilan cepat.");
    await page.getByRole("button", { name: /Lanjut ke Langkah 3/i }).click();

    // Langkah 3: Lokasi Peta
    await page.getByLabel(/Kota \/ Kabupaten/i).selectOption("Makassar");
    await page.getByLabel(/Kecamatan/i).selectOption("Panakkukang");
    await page.getByRole("button", { name: /Lanjut ke Langkah 4/i }).click();

    // Langkah 4: Verifikasi & Kirim
    await page.getByRole("checkbox").check();
    await page
      .getByRole("button", { name: /Kirim Pendaftaran untuk Verifikasi/i })
      .click();

    await expect(page).toHaveURL("/provider/dashboard");
    await expect(page.getByTestId("provider-pending-banner")).toBeVisible();

    // Admin menerima registrasi penyedia jasa di /admin
    await adminPage.goto("/admin");
    const applicantCard = adminPage
      .locator("article")
      .filter({ hasText: "Servis AC Berkah Panakkukang E2E" });
    await expect(applicantCard).toBeVisible();
    await applicantCard.getByTestId("approve-provider-btn").click();
    await expect(adminPage.getByRole("status")).toContainText(/diterima/i);

    // Kembali ke dashboard provider -> sudah aktif & bisa toggle Online/Offline
    await page.reload();
    await expect(
      page.getByRole("heading", { name: /Dashboard Mitra Beresmi/i })
    ).toBeVisible();
    await expect(page.getByTestId("provider-pending-banner")).toHaveCount(0);

    await page.getByRole("button", { name: /Matikan ke Offline/i }).click();
    await expect(page.getByRole("status")).toContainText(/kini Offline/i);

    await page.getByRole("button", { name: /Aktifkan Status Online/i }).click();
    await expect(page.getByRole("status")).toContainText(/kini Online/i);
  });

  test("failure state: akses non-provider ditolak & network error saat toggle status", async ({
    customerPage,
    provider1Page,
  }) => {
    await customerPage.goto("/provider/dashboard");
    await expect(
      customerPage.getByRole("heading", { name: /Akses Khusus Penyedia Jasa/i })
    ).toBeVisible();

    await provider1Page.goto("/provider/dashboard");
    await provider1Page.route("**/api/providers/me", (route) => route.abort());
    await provider1Page
      .getByRole("button", {
        name: /Matikan ke Offline|Aktifkan Status Online/i,
      })
      .click();
    await expect(
      provider1Page.locator('[role="alert"]:not(#__next-route-announcer__)')
    ).toContainText(/Koneksi gagal/i);
  });
});
