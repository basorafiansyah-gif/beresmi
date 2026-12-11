import { test, expect } from "./fixtures/auth";
import { resetE2eDatabase } from "./helpers/db";

test.describe("Journey 5: Pelaporan & Panel Moderasi Superadmin", () => {
  test.beforeEach(() => {
    resetE2eDatabase();
  });

  test("happy path: customer melapor dari chat, admin pantau read-only, suspend provider, & selesaikan laporan", async ({
    customerPage,
    adminPage,
  }) => {
    // 1. Customer membuka order seed yang sudah selesai (req-seed-1) dan mengirim laporan
    await customerPage.goto("/chat/req-seed-1");
    await customerPage.getByRole("button", { name: "Laporkan" }).click();

    await expect(customerPage.getByRole("dialog")).toBeVisible();
    await customerPage.getByText("Tarif tidak sesuai kesepakatan awal").click();
    await customerPage
      .getByLabel(/Catatan Tambahan/i)
      .fill("Tarif di lapangan berbeda dari estimasi awal E2E.");
    await customerPage.getByRole("button", { name: /Kirim Laporan/i }).click();

    await expect(
      customerPage.getByRole("heading", { name: /Laporan Diterima/i })
    ).toBeVisible();
    await customerPage.getByRole("button", { name: "Selesai" }).click();

    // 2. Superadmin memantau /chat/req-seed-1 dalam mode baca-saja
    await adminPage.goto("/chat/req-seed-1");
    await expect(adminPage.getByTestId("admin-readonly-banner")).toBeVisible();
    await expect(adminPage.getByTestId("mark-completed-btn")).toHaveCount(0);

    // 3. Admin membuka /admin, berpindah ke tab Laporan Profil, men-suspend provider & menandai laporan selesai
    await adminPage.goto("/admin");
    await adminPage.getByRole("tab", { name: /Laporan Profil/i }).click();
    await expect(
      adminPage.getByText("Tarif di lapangan berbeda dari estimasi awal E2E.")
    ).toBeVisible();

    const reportCard = adminPage
      .locator("article")
      .filter({ hasText: "Tarif di lapangan berbeda dari estimasi awal E2E." });

    await reportCard.getByRole("button", { name: /Tangguhkan Akun/i }).click();
    await expect(adminPage.getByRole("status")).toContainText(/ditangguhkan/i);

    await reportCard.getByRole("button", { name: /Tandai Selesai/i }).click();
    await expect(adminPage.getByRole("status")).toContainText(
      /Laporan ditandai selesai/i
    );
  });

  test("failure state: non-admin ditolak di /admin & customer tidak bisa lapor provider tanpa order", async ({
    customerPage,
    adminPage,
  }) => {
    // Non-admin mencoba mengakses /admin
    await customerPage.goto("/admin");
    await expect(
      customerPage.getByRole("heading", { name: /Akses Ditolak/i })
    ).toBeVisible();

    // Customer mencoba melaporkan provider (prov-2) yang belum pernah dipesan via API
    const res = await customerPage.request.post("/api/reports", {
      data: {
        provider_id: "prov-2",
        reason: "fake_service",
        notes: "Mencoba lapor tanpa order",
      },
    });
    expect(res.status()).toBe(403);

    // Network error saat admin mencoba moderasi
    await adminPage.goto("/admin");
    await adminPage.getByRole("tab", { name: /Laporan Profil/i }).click();
    await adminPage.route("**/api/admin/reports/*", (route) => route.abort());
    await adminPage
      .getByRole("button", { name: /Tandai Selesai/i })
      .first()
      .click();
    await expect(
      adminPage.locator('[role="alert"]:not(#__next-route-announcer__)')
    ).toContainText(/Gagal memperbarui status laporan/i);
  });
});
