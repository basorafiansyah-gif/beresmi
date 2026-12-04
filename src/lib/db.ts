import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { seedDatabase } from "./seed-data";

const globalForDb = globalThis as typeof globalThis & {
  __beresmiDb?: DatabaseSync;
};

function initializeSchema(db: DatabaseSync): void {
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('customer', 'provider', 'superadmin')),
      token_version INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS provider_profiles (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
      category TEXT NOT NULL CHECK (category IN (
        'Tukang Bangunan',
        'Servis AC/Elektronik',
        'Jasa Jahit',
        'Sedot WC',
        'Tukang Ledeng/Pipa',
        'Servis Motor/Mobil Panggilan'
      )),
      business_name TEXT NOT NULL,
      description TEXT NOT NULL,
      price_estimate TEXT NOT NULL,
      city TEXT NOT NULL CHECK (city IN ('Makassar', 'Maros', 'Gowa')),
      district TEXT NOT NULL,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      is_available INTEGER NOT NULL DEFAULT 1,
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
      rating_avg REAL NOT NULL DEFAULT 0,
      review_count INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS service_requests (
      id TEXT PRIMARY KEY,
      customer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      category TEXT NOT NULL CHECK (category IN (
        'Tukang Bangunan',
        'Servis AC/Elektronik',
        'Jasa Jahit',
        'Sedot WC',
        'Tukang Ledeng/Pipa',
        'Servis Motor/Mobil Panggilan'
      )),
      customer_lat REAL NOT NULL,
      customer_lng REAL NOT NULL,
      customer_district TEXT NOT NULL,
      notes TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN (
        'searching',
        'accepted',
        'completed',
        'no_provider_available',
        'cancelled'
      )),
      matched_provider_id TEXT REFERENCES provider_profiles(id) ON DELETE SET NULL,
      search_expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      accepted_at TEXT,
      completed_at TEXT
    );

    CREATE TABLE IF NOT EXISTS dispatch_attempts (
      id TEXT PRIMARY KEY,
      request_id TEXT NOT NULL REFERENCES service_requests(id) ON DELETE CASCADE,
      provider_id TEXT NOT NULL REFERENCES provider_profiles(id) ON DELETE CASCADE,
      attempt_order INTEGER NOT NULL CHECK (attempt_order IN (1, 2, 3)),
      distance_km REAL NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('pending', 'accepted', 'rejected', 'expired')),
      expires_at TEXT NOT NULL,
      responded_at TEXT,
      UNIQUE (request_id, provider_id),
      UNIQUE (request_id, attempt_order)
    );

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      request_id TEXT NOT NULL REFERENCES service_requests(id) ON DELETE CASCADE,
      sender_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      body TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id TEXT PRIMARY KEY,
      request_id TEXT NOT NULL UNIQUE REFERENCES service_requests(id) ON DELETE CASCADE,
      customer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      provider_id TEXT NOT NULL REFERENCES provider_profiles(id) ON DELETE CASCADE,
      rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
      comment TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS provider_reports (
      id TEXT PRIMARY KEY,
      provider_id TEXT NOT NULL REFERENCES provider_profiles(id) ON DELETE CASCADE,
      reporter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      reason TEXT NOT NULL CHECK (reason IN ('no_show', 'price_mismatch', 'rude_behavior', 'fake_service', 'other')),
      notes TEXT NOT NULL DEFAULT '',
      is_resolved INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_provider_dispatch ON provider_profiles(category, status, is_available);
    CREATE INDEX IF NOT EXISTS idx_requests_status ON service_requests(status, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_requests_customer ON service_requests(customer_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_requests_provider ON service_requests(matched_provider_id, status);
    CREATE INDEX IF NOT EXISTS idx_attempts_provider_status ON dispatch_attempts(provider_id, status, expires_at);
    CREATE INDEX IF NOT EXISTS idx_attempts_request ON dispatch_attempts(request_id, attempt_order);
    CREATE INDEX IF NOT EXISTS idx_messages_request ON messages(request_id, created_at ASC);
    CREATE INDEX IF NOT EXISTS idx_reviews_provider ON reviews(provider_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_reports_resolved ON provider_reports(is_resolved, created_at DESC);
  `);
}

export function getDb(): DatabaseSync {
  if (globalForDb.__beresmiDb) {
    return globalForDb.__beresmiDb;
  }

  const dataDir =
    process.env.BERESIN_DATA_DIR?.trim() ||
    (process.env.VERCEL === "1"
      ? path.join("/tmp", "beresmi-data")
      : path.join(process.cwd(), "data"));
  if (!fs.existsSync(/*turbopackIgnore: true*/ dataDir)) {
    fs.mkdirSync(/*turbopackIgnore: true*/ dataDir, { recursive: true });
  }

  const dbPath = path.join(dataDir, "beresmi.db");
  const db = new DatabaseSync(/*turbopackIgnore: true*/ dbPath);
  initializeSchema(db);
  seedDatabase(db);

  globalForDb.__beresmiDb = db;
  return db;
}
