import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const DB_PATH = path.resolve(process.cwd(), "data-e2e", "beresmi.db");

function openE2eDb(): DatabaseSync {
  const db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
  return db;
}

export function resetE2eDatabase(): void {
  const db = openE2eDb();
  try {
    db.exec("BEGIN IMMEDIATE");
    db.exec(`
      DELETE FROM reviews WHERE id != 'rev-seed-1' AND id != 'rev-seed-2';
      DELETE FROM messages WHERE id != 'msg-seed-1' AND id != 'msg-seed-2';
      DELETE FROM dispatch_attempts WHERE id != 'att-seed-1';
      DELETE FROM service_requests WHERE id NOT IN ('req-seed-1', 'req-seed-2');
      DELETE FROM provider_reports WHERE id != 'rep-seed-1';
      UPDATE provider_reports SET is_resolved = 0 WHERE id = 'rep-seed-1';
      DELETE FROM provider_profiles WHERE user_id IN (
        SELECT id FROM users WHERE email LIKE '%@e2e.beresmi.id'
      );
      DELETE FROM users WHERE email LIKE '%@e2e.beresmi.id';
      UPDATE provider_profiles SET status = 'active', is_available = 1, rejection_reason = NULL WHERE id NOT LIKE 'prov-pending-%';
      UPDATE provider_profiles SET status = 'pending', is_available = 0, rejection_reason = NULL WHERE id LIKE 'prov-pending-%';
      UPDATE users SET token_version = 1 WHERE email LIKE '%@beresmi.id';
    `);
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  } finally {
    db.close();
  }
}

export function setCategoryAvailability(
  category: string,
  available: boolean
): void {
  const db = openE2eDb();
  try {
    db.prepare(
      "UPDATE provider_profiles SET is_available = ? WHERE category = ?"
    ).run(available ? 1 : 0, category);
  } finally {
    db.close();
  }
}

export function setProviderAvailability(
  providerId: string,
  available: boolean
): void {
  const db = openE2eDb();
  try {
    db.prepare(
      "UPDATE provider_profiles SET is_available = ? WHERE id = ?"
    ).run(available ? 1 : 0, providerId);
  } finally {
    db.close();
  }
}

export function expirePendingAttempt(requestId: string): void {
  const db = openE2eDb();
  try {
    const pastIso = new Date(Date.now() - 5000).toISOString();
    db.prepare(
      "UPDATE dispatch_attempts SET expires_at = ? WHERE request_id = ? AND status = 'pending'"
    ).run(pastIso, requestId);
  } finally {
    db.close();
  }
}
