import { test, expect } from "./fixtures/auth";
import { resetE2eDatabase } from "./helpers/db";

test.describe("Journey 4: Siklus Order Lengkap (Reject -> Accept -> Chat -> Selesai -> Ulasan)", () => {
  test.beforeEach(() => {
    resetE2eDatabase();
  });

  test("happy path: provider #1 menolak, provider #2 menerima, chat real-time, selesai, dan ulasan 5 bintang", async ({
    customerPage,
    provider1Page,
    provider2Page,
    customer2Page,
  }) => {
    // 1. Buka dashboard kedua mitra sebelum customer memesan
    await provider1Page.goto("/provider/dashboard");
    await provider2Page.goto("/provider/dashboard");

    // 2. Customer memilih Servis AC/Elektronik di Panakkukang (kandidat #1 = ac1/prov-1, #2 = ac2/prov-2)
    await customerPage.goto("/");
    await customerPage.getByRole("button", { name: /Pilih Kecamatan/i }).click();
    await customerPage.getByLabel(/Kota \/ Kabupaten/i).selectOption("Makassar");
    await customerPage.getByLabel(/Kecamatan/i).selectOption("Panakkukang");
    await customerPage
      .getByLabel(/Catatan Kebutuhan/i)
      .fill("Cuci 2 AC split kamar utama dan ruang tamu.");

    await customerPage
      .getByRole("button", { name: /Cari Penyedia Jasa/i })
      .click();
    await expect(customerPage).toHaveURL(/\/request\/req-.*\/matching/);
    const requestId = customerPage.url().match(/\/request\/([^/]+)\/matching/)?.[1];
    expect(requestId).toBeTruthy();

    // 3. Provider #1 menerima tawaran dan menekan Tolak
    await expect(provider1Page.getByTestId("incoming-offer-card")).toBeVisible({
      timeout: 10_000,
    });
    await provider1Page.getByTestId("reject-offer-btn").click();
    await expect(provider1Page.getByRole("status")).toContainText(
      /Tawaran ditolak/i
    );

    // 4. Tawaran otomatis berpindah ke Provider #2, lalu Provider #2 menekan Terima Order
    await expect(provider2Page.getByTestId("incoming-offer-card")).toBeVisible({
      timeout: 10_000,
    });
    await provider2Page.getByTestId("accept-offer-btn").click();

    await expect(provider2Page).toHaveURL(`/chat/${requestId}`);
    await expect(customerPage).toHaveURL(`/chat/${requestId}`, {
      timeout: 10_000,
    });

    // 5. Failure state: user lain (customer2) tidak boleh mengakses ruang chat ini
    await customer2Page.goto(`/chat/${requestId}`);
    await expect(
      customer2Page.getByRole("heading", { name: /Akses Ditolak/i })
    ).toBeVisible();

    // 6. Customer dan Provider #2 saling berkirim pesan chat
    await customerPage
      .getByLabel("Ketik pesan chat")
      .fill("Halo Pak, rumah pagar hijau di Jl. Boulevard.");
    await customerPage.getByRole("button", { name: "Kirim pesan" }).click();
    await expect(
      customerPage.getByText("Halo Pak, rumah pagar hijau di Jl. Boulevard.")
    ).toBeVisible();

    await expect(
      provider2Page.getByText("Halo Pak, rumah pagar hijau di Jl. Boulevard.")
    ).toBeVisible({ timeout: 10_000 });

    await provider2Page
      .getByLabel("Ketik pesan chat")
      .fill("Siap, saya meluncur 15 menit lagi.");
    await provider2Page.getByRole("button", { name: "Kirim pesan" }).click();
    await expect(
      customerPage.getByText("Siap, saya meluncur 15 menit lagi.")
    ).toBeVisible({ timeout: 10_000 });

    // 7. Provider #2 menandai layanan selesai
    await provider2Page.getByTestId("mark-completed-btn").click();
    await expect(
      provider2Page.getByText(/Sesi chat ditutup karena pesanan telah selesai/i)
    ).toBeVisible();

    // 8. Customer melihat status selesai (read-only chat) dan mengirim ulasan bintang 5
    await expect(
      customerPage.getByText(/Layanan Selesai — Beri Rating & Ulasan/i)
    ).toBeVisible({ timeout: 10_000 });

    // Validasi komentar hanya spasi
    await customerPage.getByLabel("Komentar Ulasan").fill("   ");
    await customerPage.getByRole("button", { name: /Kirim Ulasan/i }).click();
    await expect(
      customerPage.getByText(/Tuliskan komentar singkat/i)
    ).toBeVisible();

    // Kirim ulasan 5 bintang
    await customerPage.getByRole("radio", { name: "5 bintang" }).click();
    await customerPage
      .getByLabel("Komentar Ulasan")
      .fill("Pengerjaan sangat cepat, AC langsung dingin kembali.");
    await customerPage.getByRole("button", { name: /Kirim Ulasan/i }).click();

    await expect(
      customerPage.getByText("Pengerjaan sangat cepat, AC langsung dingin kembali.")
    ).toBeVisible();

    // 9. Verifikasi pesanan & ulasan muncul di halaman Riwayat (/history)
    await customerPage.goto("/history");
    await expect(
      customerPage.getByText("Cuci 2 AC split kamar utama dan ruang tamu.")
    ).toBeVisible();
  });
});
