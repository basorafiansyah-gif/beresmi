import type { DbClient } from "./db";
import { hashPasswordSync } from "./password";

export async function seedDatabase(db: DbClient): Promise<void> {
  const existing = await db.queryOne<{ count: number | string }>(
    "SELECT COUNT(*) AS count FROM users"
  );

  if (existing && Number(existing.count) > 0) {
    return;
  }

  const now = "2026-12-01T09:00:00.000Z";
  if (
    process.env.NODE_ENV === "production" &&
    process.env.ALLOW_E2E_SEED !== "true"
  ) {
    const prodAdminPassword = process.env.SEED_ADMIN_PASSWORD?.trim();
    if (!prodAdminPassword || prodAdminPassword.length < 12) {
      return;
    }
    await db.execute(
      "INSERT INTO users (id, email, password_hash, full_name, role, token_version, created_at) VALUES (?, ?, ?, ?, 'admin', 1, ?) ON CONFLICT (id) DO NOTHING",
      [
        "usr-admin",
        "admin@beresmi.id",
        hashPasswordSync(prodAdminPassword),
        "Admin Beresmi",
        new Date().toISOString(),
      ]
    );
    return;
  }

  const isDevOrDemo = true;

  const adminPassword =
    process.env.SEED_ADMIN_PASSWORD?.trim() || "AdminBeresmi123!";
  const customerHash = hashPasswordSync("Customer123!");
  const providerHash = hashPasswordSync("Provider123!");

  await db.withTransaction(async (tx) => {
    const insertUserSql =
      "INSERT INTO users (id, email, password_hash, full_name, role, token_version, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)";

    if (adminPassword) {
      await tx.execute(insertUserSql, [
        "usr-admin",
        "admin@beresmi.id",
        hashPasswordSync(adminPassword),
        "Admin Beresmi",
        "admin",
        now,
      ]);
    }

    await tx.execute(insertUserSql, [
      "usr-customer-1",
      "customer@beresmi.id",
      customerHash,
      "Andi Pratama",
      "customer",
      now,
    ]);
    await tx.execute(insertUserSql, [
      "usr-customer-2",
      "rina@beresmi.id",
      customerHash,
      "Rina Kartika",
      "customer",
      now,
    ]);

    if (isDevOrDemo) {
      await tx.execute(insertUserSql, [
        "usr-provider-unboarded",
        "mitra.baru@beresmi.id",
        providerHash,
        "Hendra Wijaya",
        "provider",
        now,
      ]);
    }

    const providerSeed = [
      {
        userId: "usr-prov-1",
        email: "ac1@beresmi.id",
        fullName: "Daeng Ardi",
        profileId: "prov-1",
        category: "Servis AC/Elektronik",
        businessName: "Dingin Jaya Servis AC Panakkukang",
        description:
          "Cuci AC split/inverter, isi freon R32/R410A, perbaikan kulkas dan mesin cuci panggilan cepat area Makassar.",
        priceEstimate: "Rp 75.000 - Rp 150.000 / unit",
        city: "Makassar",
        district: "Panakkukang",
        lat: -5.1538,
        lng: 119.4468,
        isAvailable: 1,
        status: "active",
      },
      {
        userId: "usr-prov-2",
        email: "ac2@beresmi.id",
        fullName: "Syamsul Bahri",
        profileId: "prov-2",
        category: "Servis AC/Elektronik",
        businessName: "Sejuk Mandiri AC Rappocini",
        description:
          "Servis AC bocor, ganti kapasitor, cuci besar, dan perbaikan dispenser/kulkas wilayah Makassar & Gowa.",
        priceEstimate: "Rp 70.000 - Rp 180.000",
        city: "Makassar",
        district: "Rappocini",
        lat: -5.1672,
        lng: 119.4361,
        isAvailable: 1,
        status: "active",
      },
      {
        userId: "usr-prov-3",
        email: "ac3@beresmi.id",
        fullName: "Ilham Mansur",
        profileId: "prov-3",
        category: "Servis AC/Elektronik",
        businessName: "Teknik Sejuk Maros",
        description:
          "Bongkar pasang AC baru/bekas, cuci berkala, perbaikan modul PCB AC & kulkas wilayah Maros dan Tamalanrea.",
        priceEstimate: "Rp 70.000 - Rp 250.000",
        city: "Maros",
        district: "Turikale",
        lat: -5.0052,
        lng: 119.5735,
        isAvailable: 1,
        status: "active",
      },
      {
        userId: "usr-prov-4",
        email: "bangunan1@beresmi.id",
        fullName: "Pak Baso",
        profileId: "prov-4",
        category: "Tukang Bangunan",
        businessName: "Tukang Bangunan Harian Pak Baso",
        description:
          "Renovasi dapur, pasang keramik, atap bocor, pengecatan rumah, dan plester dinding rapi bergaransi.",
        priceEstimate: "Rp 160.000 - Rp 220.000 / hari",
        city: "Makassar",
        district: "Rappocini",
        lat: -5.1662,
        lng: 119.4369,
        isAvailable: 1,
        status: "active",
      },
      {
        userId: "usr-prov-5",
        email: "bangunan2@beresmi.id",
        fullName: "Kamaruddin",
        profileId: "prov-5",
        category: "Tukang Bangunan",
        businessName: "Mandor Kamaruddin Konstruksi Maros",
        description:
          "Pekerjaan batu bata, pasang kanopi baja ringan, plafon PVC/gypsum, dan perbaikan rembesan atap.",
        priceEstimate: "Rp 150.000 - Rp 210.000 / hari",
        city: "Maros",
        district: "Mandai",
        lat: -5.0681,
        lng: 119.5458,
        isAvailable: 1,
        status: "active",
      },
      {
        userId: "usr-prov-6",
        email: "bangunan3@beresmi.id",
        fullName: "Daeng Tiro",
        profileId: "prov-6",
        category: "Tukang Bangunan",
        businessName: "Renovasi Cepat Somba Opu",
        description:
          "Perbaikan dak bocor, pasang pintu/jendela, acian dinding, dan perbaikan pagar rumah wilayah Gowa & Makassar.",
        priceEstimate: "Rp 150.000 - Rp 200.000 / hari",
        city: "Gowa",
        district: "Somba Opu",
        lat: -5.2065,
        lng: 119.4548,
        isAvailable: 1,
        status: "active",
      },
      {
        userId: "usr-prov-7",
        email: "ledeng1@beresmi.id",
        fullName: "Rahmat Hidayat",
        profileId: "prov-7",
        category: "Tukang Ledeng/Pipa",
        businessName: "Klinik Pipa & Pompa Air Tamalanrea",
        description:
          "Atasi pipa bocor, pasang tandon air, perbaikan pompa Shimizu/Sanyo, dan saluran mampet tanpa bongkar besar.",
        priceEstimate: "Rp 100.000 - Rp 250.000",
        city: "Makassar",
        district: "Tamalanrea",
        lat: -5.1338,
        lng: 119.4932,
        isAvailable: 1,
        status: "active",
      },
      {
        userId: "usr-prov-8",
        email: "ledeng2@beresmi.id",
        fullName: "Syarifuddin",
        profileId: "prov-8",
        category: "Tukang Ledeng/Pipa",
        businessName: "Tukang Pipa & Sanitary Sungguminasa",
        description:
          "Instalasi air panas/dingin, pasang kloset duduk, perbaikan kran patah, dan kuras tandon wilayah Gowa.",
        priceEstimate: "Rp 90.000 - Rp 220.000",
        city: "Gowa",
        district: "Somba Opu",
        lat: -5.2054,
        lng: 119.4541,
        isAvailable: 1,
        status: "active",
      },
      {
        userId: "usr-prov-9",
        email: "jahit1@beresmi.id",
        fullName: "Ibu Hasnah",
        profileId: "prov-9",
        category: "Jasa Jahit",
        businessName: "Rumah Jahit & Vermak Baji Gau",
        description:
          "Terima jahit kebaya, seragam kerja/sekolah, jas, serta vermak celana dan resleting cepat bisa ditunggu.",
        priceEstimate: "Rp 25.000 - Rp 180.000",
        city: "Makassar",
        district: "Mamajang",
        lat: -5.1564,
        lng: 119.4162,
        isAvailable: 1,
        status: "active",
      },
      {
        userId: "usr-prov-10",
        email: "jahit2@beresmi.id",
        fullName: "Nurul Aulia",
        profileId: "prov-10",
        category: "Jasa Jahit",
        businessName: "Modiste & Vermak Pallangga",
        description:
          "Jahit gamis, kemeja batik, potong panjang celana, serta rombak ukuran baju pesta dengan hasil rapi.",
        priceEstimate: "Rp 20.000 - Rp 160.000",
        city: "Gowa",
        district: "Pallangga",
        lat: -5.2238,
        lng: 119.4439,
        isAvailable: 1,
        status: "active",
      },
      {
        userId: "usr-prov-11",
        email: "sedotwc1@beresmi.id",
        fullName: "H. Syahrul",
        profileId: "prov-11",
        category: "Sedot WC",
        businessName: "Sedot WC & Limbah Manggala Bersih",
        description:
          "Armada tangki vakum bertenaga besar, selang panjang hingga 60 meter untuk lorong sempit. Kerja bersih & cepat.",
        priceEstimate: "Rp 350.000 - Rp 550.000 / tangki",
        city: "Makassar",
        district: "Manggala",
        lat: -5.1642,
        lng: 119.4831,
        isAvailable: 1,
        status: "active",
      },
      {
        userId: "usr-prov-12",
        email: "sedotwc2@beresmi.id",
        fullName: "Ahmad Bakri",
        profileId: "prov-12",
        category: "Sedot WC",
        businessName: "Layanan Sedot WC Maros-Makassar Express",
        description:
          "Sedot septic tank penuh, pelancaran WC tersumbat tanpa bahan kimia keras, siap dipanggil ke Maros & Biringkanaya.",
        priceEstimate: "Rp 350.000 - Rp 500.000",
        city: "Maros",
        district: "Maros Baru",
        lat: -5.0031,
        lng: 119.5396,
        isAvailable: 1,
        status: "active",
      },
      {
        userId: "usr-prov-13",
        email: "montir1@beresmi.id",
        fullName: "Fajar Ramadhan",
        profileId: "prov-13",
        category: "Servis Motor/Mobil Panggilan",
        businessName: "Montir Panggilan 24 Jam Makassar Selatan",
        description:
          "Jumper aki mobil/motor, ganti oli di rumah, servis injeksi, dan penanganan mogok darurat di jalan.",
        priceEstimate: "Rp 80.000 - Rp 200.000 + suku cadang",
        city: "Makassar",
        district: "Tamalate",
        lat: -5.1819,
        lng: 119.4182,
        isAvailable: 1,
        status: "active",
      },
      {
        userId: "usr-prov-14",
        email: "montir2@beresmi.id",
        fullName: "Rizal Hakim",
        profileId: "prov-14",
        category: "Servis Motor/Mobil Panggilan",
        businessName: "Gowa Oto Panggilan (Motor & Mobil)",
        description:
          "Servis rutin motor matic/kopling, ganti kampas rem, cek kelistrikan mobil, dan penggantian aki antar-pasang.",
        priceEstimate: "Rp 75.000 - Rp 180.000",
        city: "Gowa",
        district: "Somba Opu",
        lat: -5.1972,
        lng: 119.4685,
        isAvailable: 1,
        status: "active",
      },
    ];

    const insertProviderSql = `INSERT INTO provider_profiles (
        id, user_id, category, business_name, description, price_estimate,
        city, district, latitude, longitude, is_available, status,
        rating_avg, review_count, updated_at, phone, experience_years,
        service_area_note, submitted_at, reviewed_at, reviewed_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?, ?, ?, ?, ?, ?)`;

    for (const p of providerSeed) {
      await tx.execute(insertUserSql, [
        p.userId,
        p.email,
        providerHash,
        p.fullName,
        "provider",
        now,
      ]);
      await tx.execute(insertProviderSql, [
        p.profileId,
        p.userId,
        p.category,
        p.businessName,
        p.description,
        p.priceEstimate,
        p.city,
        p.district,
        p.lat,
        p.lng,
        p.isAvailable,
        p.status,
        now,
        "0812-4100-0000",
        4,
        `Melayani area Kec. ${p.district}, ${p.city} dan sekitarnya (08:00 - 20:00 WITA).`,
        now,
        now,
        "usr-admin",
      ]);
    }

    // Seed 2 pending provider applications for Admin approval queue demo
    const pendingSeed = [
      {
        userId: "usr-prov-pending-1",
        email: "calon.ac@beresmi.id",
        fullName: "Arifuddin Saleh",
        profileId: "prov-pending-1",
        category: "Servis AC/Elektronik",
        businessName: "Bintang Sejuk AC & Kulkas Biringkanaya",
        description:
          "Spesialis cuci AC split/cassette, tambah freon R32/R410A, dan perbaikan kulkas 2 pintu bergaransi 30 hari.",
        priceEstimate: "Rp 75.000 - Rp 160.000 / unit",
        city: "Makassar",
        district: "Biringkanaya",
        lat: -5.1068,
        lng: 119.5125,
        phone: "0852-9914-2280",
        experienceYears: 5,
        serviceAreaNote:
          "Biringkanaya, Tamalanrea, dan perbatasan Maros. Buka setiap hari 08:00 - 21:00 WITA.",
        submittedAt: "2026-12-10T08:30:00.000Z",
      },
      {
        userId: "usr-prov-pending-2",
        email: "calon.ledeng@beresmi.id",
        fullName: "Ruslan Dg. Naba",
        profileId: "prov-pending-2",
        category: "Tukang Ledeng/Pipa",
        businessName: "Ahli Pipa & Pompa Air Somba Opu",
        description:
          "Deteksi pipa bocor tanam, perbaikan mesin pompa air rumah tangga, instalasi toren, dan pelancaran saluran kamar mandi.",
        priceEstimate: "Rp 90.000 - Rp 220.000",
        city: "Gowa",
        district: "Somba Opu",
        lat: -5.2031,
        lng: 119.4594,
        phone: "0821-8832-7741",
        experienceYears: 6,
        serviceAreaNote:
          "Sungguminasa, Somba Opu, Pallangga, dan Rappocini. Siap panggilan cepat.",
        submittedAt: "2026-12-11T11:15:00.000Z",
      },
    ];

    for (const p of pendingSeed) {
      await tx.execute(insertUserSql, [
        p.userId,
        p.email,
        providerHash,
        p.fullName,
        "provider",
        p.submittedAt,
      ]);
      await tx.execute(insertProviderSql, [
        p.profileId,
        p.userId,
        p.category,
        p.businessName,
        p.description,
        p.priceEstimate,
        p.city,
        p.district,
        p.lat,
        p.lng,
        0,
        "pending",
        p.submittedAt,
        p.phone,
        p.experienceYears,
        p.serviceAreaNote,
        p.submittedAt,
        null,
        null,
      ]);
    }

    await tx.execute(
      `INSERT INTO service_requests (
        id, customer_id, category, customer_lat, customer_lng, customer_district,
        notes, status, matched_provider_id, search_expires_at, created_at, accepted_at, completed_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'completed', ?, ?, ?, ?, ?)`,
      [
        "req-seed-1",
        "usr-customer-1",
        "Servis AC/Elektronik",
        -5.1536,
        119.4494,
        "Kec. Panakkukang, Makassar",
        "Cuci 2 unit AC kamar 1 PK, air sempat menetes.",
        "prov-1",
        "2026-12-02T10:18:00.000Z",
        "2026-12-02T10:15:00.000Z",
        "2026-12-02T10:15:32.000Z",
        "2026-12-02T12:40:00.000Z",
      ]
    );

    await tx.execute(
      `INSERT INTO dispatch_attempts (
        id, request_id, provider_id, attempt_order, distance_km, status, expires_at, responded_at
      ) VALUES (?, ?, ?, 1, 0.3, 'accepted', ?, ?)`,
      [
        "att-seed-1",
        "req-seed-1",
        "prov-1",
        "2026-12-02T10:16:00.000Z",
        "2026-12-02T10:15:32.000Z",
      ]
    );

    await tx.execute(
      "INSERT INTO messages (id, request_id, sender_id, body, created_at) VALUES (?, ?, ?, ?, ?)",
      [
        "msg-seed-1",
        "req-seed-1",
        "usr-prov-1",
        "Halo Pak Andi, saya siap meluncur ke Panakkukang sekitar 20 menit lagi.",
        "2026-12-02T10:16:10.000Z",
      ]
    );
    await tx.execute(
      "INSERT INTO messages (id, request_id, sender_id, body, created_at) VALUES (?, ?, ?, ?, ?)",
      [
        "msg-seed-2",
        "req-seed-1",
        "usr-customer-1",
        "Siap Daeng, rumah pagar abu-abu di samping masjid.",
        "2026-12-02T10:17:05.000Z",
      ]
    );

    await tx.execute(
      "INSERT INTO reviews (id, request_id, customer_id, provider_id, rating, comment, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [
        "rev-seed-1",
        "req-seed-1",
        "usr-customer-1",
        "prov-1",
        5,
        "Teknisi datang tepat waktu, cuci 2 unit AC bersih dan dingin kembali.",
        "2026-12-02T13:00:00.000Z",
      ]
    );

    await tx.execute(
      `INSERT INTO service_requests (
        id, customer_id, category, customer_lat, customer_lng, customer_district,
        notes, status, matched_provider_id, search_expires_at, created_at, accepted_at, completed_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'completed', ?, ?, ?, ?, ?)`,
      [
        "req-seed-2",
        "usr-customer-2",
        "Tukang Bangunan",
        -5.1684,
        119.4357,
        "Kec. Rappocini, Makassar",
        "Perbaikan talang atap bocor di area dapur belakang.",
        "prov-4",
        "2026-12-03T08:03:00.000Z",
        "2026-12-03T08:00:00.000Z",
        "2026-12-03T08:00:25.000Z",
        "2026-12-03T13:15:00.000Z",
      ]
    );

    await tx.execute(
      "INSERT INTO reviews (id, request_id, customer_id, provider_id, rating, comment, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [
        "rev-seed-2",
        "req-seed-2",
        "usr-customer-2",
        "prov-4",
        4,
        "Pengerjaan rapi dan kebocoran langsung beres.",
        "2026-12-03T13:30:00.000Z",
      ]
    );

    await tx.execute(`
      UPDATE provider_profiles
      SET
        rating_avg = COALESCE((
          SELECT ROUND(AVG(r.rating), 1)
          FROM reviews r
          WHERE r.provider_id = provider_profiles.id
        ), 0),
        review_count = (
          SELECT COUNT(*)
          FROM reviews r
          WHERE r.provider_id = provider_profiles.id
        )
    `);

    await tx.execute(
      `INSERT INTO provider_reports (id, provider_id, reporter_id, reason, notes, is_resolved, created_at)
       VALUES (?, ?, ?, ?, ?, 0, ?)`,
      [
        "rep-seed-1",
        "prov-5",
        "usr-customer-2",
        "price_mismatch",
        "Estimasi awal berbeda saat di lokasi, mohon konfirmasi standar tarif mitra.",
        "2026-12-04T16:10:00.000Z",
      ]
    );
  });
}
