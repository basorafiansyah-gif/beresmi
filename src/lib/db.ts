import fs from "node:fs";
import path from "node:path";
import type { Pool as PgPool, PoolClient } from "pg";
import type { DatabaseSync as SqliteDatabaseSync } from "node:sqlite";
import { seedDatabase } from "./seed-data";

export type SqlParam = string | number | boolean | null;

export interface DbExecutor {
  queryOne<T = Record<string, unknown>>(
    sql: string,
    params?: SqlParam[]
  ): Promise<T | undefined>;
  queryAll<T = Record<string, unknown>>(
    sql: string,
    params?: SqlParam[]
  ): Promise<T[]>;
  execute(sql: string, params?: SqlParam[]): Promise<{ changes: number }>;
}

export interface DbClient extends DbExecutor {
  dialect: "postgres" | "sqlite";
  withTransaction<T>(fn: (tx: DbExecutor) => Promise<T>): Promise<T>;
}

const SCHEMA_MIGRATION_VERSION = 3;

const globalForDb = globalThis as typeof globalThis & {
  __beresmiDbClient?: DbClient;
  __beresmiInitPromise?: Promise<DbClient>;
  __beresmiSchemaVersion?: number;
  __beresmiMigrationPromise?: Promise<void>;
};

function toPgSql(sql: string): string {
  let index = 0;
  return sql.replace(/\?/g, () => {
    index += 1;
    return `$${index}`;
  });
}

function getPostgresConnectionString(): string | null {
  const url =
    process.env.DATABASE_URL?.trim() ||
    process.env.POSTGRES_URL?.trim() ||
    process.env.SUPABASE_DB_URL?.trim();
  return url || null;
}

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('customer', 'provider', 'admin', 'superadmin')),
    token_version INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS provider_profiles (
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
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    is_available INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'rejected', 'suspended')),
    rating_avg DOUBLE PRECISION NOT NULL DEFAULT 0,
    review_count INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL,
    phone TEXT NOT NULL DEFAULT '',
    experience_years INTEGER NOT NULL DEFAULT 0,
    service_area_note TEXT NOT NULL DEFAULT '',
    id_card_photo_url TEXT,
    portfolio_photo_url TEXT,
    rejection_reason TEXT,
    submitted_at TEXT NOT NULL DEFAULT '',
    reviewed_at TEXT,
    reviewed_by TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS service_requests (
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
    customer_lat DOUBLE PRECISION NOT NULL,
    customer_lng DOUBLE PRECISION NOT NULL,
    customer_district TEXT NOT NULL,
    notes TEXT NOT NULL,
    photo_url TEXT,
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
  )`,
  `CREATE TABLE IF NOT EXISTS dispatch_attempts (
    id TEXT PRIMARY KEY,
    request_id TEXT NOT NULL REFERENCES service_requests(id) ON DELETE CASCADE,
    provider_id TEXT NOT NULL REFERENCES provider_profiles(id) ON DELETE CASCADE,
    attempt_order INTEGER NOT NULL CHECK (attempt_order IN (1, 2, 3)),
    distance_km DOUBLE PRECISION NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('pending', 'accepted', 'rejected', 'expired')),
    expires_at TEXT NOT NULL,
    responded_at TEXT,
    UNIQUE (request_id, provider_id),
    UNIQUE (request_id, attempt_order)
  )`,
  `CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY,
    request_id TEXT NOT NULL REFERENCES service_requests(id) ON DELETE CASCADE,
    sender_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    body TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS reviews (
    id TEXT PRIMARY KEY,
    request_id TEXT NOT NULL UNIQUE REFERENCES service_requests(id) ON DELETE CASCADE,
    customer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    provider_id TEXT NOT NULL REFERENCES provider_profiles(id) ON DELETE CASCADE,
    rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS provider_reports (
    id TEXT PRIMARY KEY,
    provider_id TEXT NOT NULL REFERENCES provider_profiles(id) ON DELETE CASCADE,
    reporter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reason TEXT NOT NULL CHECK (reason IN ('no_show', 'price_mismatch', 'rude_behavior', 'fake_service', 'other')),
    notes TEXT NOT NULL DEFAULT '',
    is_resolved INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_provider_dispatch ON provider_profiles(category, status, is_available)`,
  `CREATE INDEX IF NOT EXISTS idx_requests_status ON service_requests(status, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_requests_customer ON service_requests(customer_id, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_requests_provider ON service_requests(matched_provider_id, status)`,
  `CREATE INDEX IF NOT EXISTS idx_attempts_provider_status ON dispatch_attempts(provider_id, status, expires_at)`,
  `CREATE INDEX IF NOT EXISTS idx_attempts_request ON dispatch_attempts(request_id, attempt_order)`,
  `CREATE INDEX IF NOT EXISTS idx_messages_request ON messages(request_id, created_at ASC)`,
  `CREATE INDEX IF NOT EXISTS idx_reviews_provider ON reviews(provider_id, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_reports_resolved ON provider_reports(is_resolved, created_at DESC)`,
];

function createPgExecutor(runner: PgPool | PoolClient): DbExecutor {
  return {
    async queryOne<T = Record<string, unknown>>(
      sql: string,
      params: SqlParam[] = []
    ): Promise<T | undefined> {
      const res = await runner.query(toPgSql(sql), params);
      return (res.rows[0] as T | undefined) ?? undefined;
    },
    async queryAll<T = Record<string, unknown>>(
      sql: string,
      params: SqlParam[] = []
    ): Promise<T[]> {
      const res = await runner.query(toPgSql(sql), params);
      return res.rows as T[];
    },
    async execute(
      sql: string,
      params: SqlParam[] = []
    ): Promise<{ changes: number }> {
      const res = await runner.query(toPgSql(sql), params);
      return { changes: res.rowCount ?? 0 };
    },
  };
}

async function createPostgresClient(connStr: string): Promise<DbClient> {
  const { Pool } = await import("pg");
  const isLocalPg =
    connStr.includes("localhost") || connStr.includes("127.0.0.1");

  const pool = new Pool({
    connectionString: connStr,
    max: 5,
    ssl: isLocalPg ? false : { rejectUnauthorized: false },
  });

  const baseExec = createPgExecutor(pool);

  const client: DbClient = {
    dialect: "postgres",
    ...baseExec,
    async withTransaction<T>(fn: (tx: DbExecutor) => Promise<T>): Promise<T> {
      const pgClient = await pool.connect();
      try {
        await pgClient.query("BEGIN");
        const result = await fn(createPgExecutor(pgClient));
        await pgClient.query("COMMIT");
        return result;
      } catch (err) {
        await pgClient.query("ROLLBACK").catch(() => undefined);
        throw err;
      } finally {
        pgClient.release();
      }
    },
  };

  for (const stmt of SCHEMA_STATEMENTS) {
    await pool.query(stmt);
  }
  await ensureLatestSchema(client);
  await seedDatabase(client);

  return client;
}

function toSqliteParams(params: SqlParam[]): (string | number | null)[] {
  return params.map((p) => (typeof p === "boolean" ? (p ? 1 : 0) : p));
}

function createSqliteExecutor(sqlite: SqliteDatabaseSync): DbExecutor {
  return {
    async queryOne<T = Record<string, unknown>>(
      sql: string,
      params: SqlParam[] = []
    ): Promise<T | undefined> {
      const row = sqlite.prepare(sql).get(...toSqliteParams(params));
      return row as T | undefined;
    },
    async queryAll<T = Record<string, unknown>>(
      sql: string,
      params: SqlParam[] = []
    ): Promise<T[]> {
      const rows = sqlite.prepare(sql).all(...toSqliteParams(params));
      return rows as unknown as T[];
    },
    async execute(
      sql: string,
      params: SqlParam[] = []
    ): Promise<{ changes: number }> {
      const info = sqlite.prepare(sql).run(...toSqliteParams(params));
      return { changes: Number(info.changes ?? 0) };
    },
  };
}

async function createSqliteClient(): Promise<DbClient> {
  const { DatabaseSync } = await import("node:sqlite");
  const dataDir =
    process.env.BERESIN_DATA_DIR?.trim() ||
    (process.env.VERCEL === "1"
      ? path.join("/tmp", "beresmi-data")
      : path.join(process.cwd(), "data"));

  if (!fs.existsSync(/*turbopackIgnore: true*/ dataDir)) {
    fs.mkdirSync(/*turbopackIgnore: true*/ dataDir, { recursive: true });
  }

  const dbPath = path.join(dataDir, "beresmi.db");
  const sqlite = new DatabaseSync(/*turbopackIgnore: true*/ dbPath);
  sqlite.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
  `);

  for (const stmt of SCHEMA_STATEMENTS) {
    sqlite.exec(stmt);
  }

  const exec = createSqliteExecutor(sqlite);
  const client: DbClient = {
    dialect: "sqlite",
    ...exec,
    async withTransaction<T>(fn: (tx: DbExecutor) => Promise<T>): Promise<T> {
      sqlite.exec("BEGIN IMMEDIATE");
      try {
        const result = await fn(exec);
        sqlite.exec("COMMIT");
        return result;
      } catch (err) {
        sqlite.exec("ROLLBACK");
        throw err;
      }
    },
  };

  await ensureLatestSchema(client);
  await seedDatabase(client);
  return client;
}

async function migratePostgresSchema(client: DbClient): Promise<void> {
  await client.execute(
    "ALTER TABLE service_requests ADD COLUMN IF NOT EXISTS photo_url TEXT"
  );

  // Drop any existing CHECK constraint on users.role and recreate with 'admin' included
  await client.execute(`
    DO $$
    DECLARE
      c RECORD;
    BEGIN
      FOR c IN
        SELECT conname
        FROM pg_constraint
        WHERE conrelid = 'users'::regclass
          AND contype = 'c'
          AND pg_get_constraintdef(oid) ILIKE '%role%'
      LOOP
        EXECUTE format('ALTER TABLE users DROP CONSTRAINT IF EXISTS %I', c.conname);
      END LOOP;
      ALTER TABLE users
        ADD CONSTRAINT users_role_check
        CHECK (role IN ('customer', 'provider', 'admin', 'superadmin'));
    EXCEPTION
      WHEN duplicate_object THEN NULL;
    END $$;
  `);

  // Drop any existing CHECK constraint on provider_profiles.status and recreate with pending/rejected included
  await client.execute(`
    DO $$
    DECLARE
      c RECORD;
    BEGIN
      FOR c IN
        SELECT conname
        FROM pg_constraint
        WHERE conrelid = 'provider_profiles'::regclass
          AND contype = 'c'
          AND pg_get_constraintdef(oid) ILIKE '%status%'
      LOOP
        EXECUTE format('ALTER TABLE provider_profiles DROP CONSTRAINT IF EXISTS %I', c.conname);
      END LOOP;
      ALTER TABLE provider_profiles
        ADD CONSTRAINT provider_profiles_status_check
        CHECK (status IN ('pending', 'active', 'rejected', 'suspended'));
    EXCEPTION
      WHEN duplicate_object THEN NULL;
    END $$;
  `);

  const providerColumns = [
    "ALTER TABLE provider_profiles ADD COLUMN IF NOT EXISTS phone TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE provider_profiles ADD COLUMN IF NOT EXISTS experience_years INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE provider_profiles ADD COLUMN IF NOT EXISTS service_area_note TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE provider_profiles ADD COLUMN IF NOT EXISTS id_card_photo_url TEXT",
    "ALTER TABLE provider_profiles ADD COLUMN IF NOT EXISTS portfolio_photo_url TEXT",
    "ALTER TABLE provider_profiles ADD COLUMN IF NOT EXISTS rejection_reason TEXT",
    "ALTER TABLE provider_profiles ADD COLUMN IF NOT EXISTS submitted_at TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE provider_profiles ADD COLUMN IF NOT EXISTS reviewed_at TEXT",
    "ALTER TABLE provider_profiles ADD COLUMN IF NOT EXISTS reviewed_by TEXT",
  ];
  for (const stmt of providerColumns) {
    await client.execute(stmt);
  }
}

async function migrateSqliteSchema(client: DbClient): Promise<void> {
  const reqCols = await client.queryAll<{ name?: string }>(
    "PRAGMA table_info(service_requests)"
  );
  if (!reqCols.some((col) => col.name === "photo_url")) {
    await client.execute(
      "ALTER TABLE service_requests ADD COLUMN photo_url TEXT"
    );
  }

  // Migrate users CHECK constraint to include 'admin' if needed
  const usersMeta = await client.queryOne<{ sql?: string }>(
    "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'users'"
  );
  if (usersMeta?.sql && !usersMeta.sql.includes("'admin'")) {
    await client.execute("PRAGMA foreign_keys = OFF");
    try {
      await client.withTransaction(async (tx) => {
        await tx.execute(`CREATE TABLE users_new (
          id TEXT PRIMARY KEY,
          email TEXT NOT NULL UNIQUE,
          password_hash TEXT NOT NULL,
          full_name TEXT NOT NULL,
          role TEXT NOT NULL CHECK (role IN ('customer', 'provider', 'admin', 'superadmin')),
          token_version INTEGER NOT NULL DEFAULT 1,
          created_at TEXT NOT NULL
        )`);
        await tx.execute(`INSERT INTO users_new (id, email, password_hash, full_name, role, token_version, created_at)
          SELECT id, email, password_hash, full_name, role, token_version, created_at FROM users`);
        await tx.execute("DROP TABLE users");
        await tx.execute("ALTER TABLE users_new RENAME TO users");
      });
    } finally {
      await client.execute("PRAGMA foreign_keys = ON");
    }
  }

  // Migrate provider_profiles CHECK constraint & new verification columns if needed
  const provMeta = await client.queryOne<{ sql?: string }>(
    "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'provider_profiles'"
  );
  const provCols = await client.queryAll<{ name?: string }>(
    "PRAGMA table_info(provider_profiles)"
  );
  const hasCol = (name: string) => provCols.some((c) => c.name === name);

  if (provMeta?.sql && !provMeta.sql.includes("'pending'")) {
    await client.execute("PRAGMA foreign_keys = OFF");
    try {
      await client.withTransaction(async (tx) => {
        await tx.execute(`CREATE TABLE provider_profiles_new (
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
          latitude DOUBLE PRECISION NOT NULL,
          longitude DOUBLE PRECISION NOT NULL,
          is_available INTEGER NOT NULL DEFAULT 0,
          status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'rejected', 'suspended')),
          rating_avg DOUBLE PRECISION NOT NULL DEFAULT 0,
          review_count INTEGER NOT NULL DEFAULT 0,
          updated_at TEXT NOT NULL,
          phone TEXT NOT NULL DEFAULT '',
          experience_years INTEGER NOT NULL DEFAULT 0,
          service_area_note TEXT NOT NULL DEFAULT '',
          id_card_photo_url TEXT,
          portfolio_photo_url TEXT,
          rejection_reason TEXT,
          submitted_at TEXT NOT NULL DEFAULT '',
          reviewed_at TEXT,
          reviewed_by TEXT
        )`);

        await tx.execute(`INSERT INTO provider_profiles_new (
          id, user_id, category, business_name, description, price_estimate,
          city, district, latitude, longitude, is_available, status,
          rating_avg, review_count, updated_at,
          phone, experience_years, service_area_note,
          id_card_photo_url, portfolio_photo_url, rejection_reason,
          submitted_at, reviewed_at, reviewed_by
        )
        SELECT
          id, user_id, category, business_name, description, price_estimate,
          city, district, latitude, longitude, is_available, status,
          rating_avg, review_count, updated_at,
          ${hasCol("phone") ? "phone" : "''"},
          ${hasCol("experience_years") ? "experience_years" : "0"},
          ${hasCol("service_area_note") ? "service_area_note" : "''"},
          ${hasCol("id_card_photo_url") ? "id_card_photo_url" : "NULL"},
          ${hasCol("portfolio_photo_url") ? "portfolio_photo_url" : "NULL"},
          ${hasCol("rejection_reason") ? "rejection_reason" : "NULL"},
          ${hasCol("submitted_at") ? "submitted_at" : "updated_at"},
          ${hasCol("reviewed_at") ? "reviewed_at" : "NULL"},
          ${hasCol("reviewed_by") ? "reviewed_by" : "NULL"}
        FROM provider_profiles`);
        await tx.execute("DROP TABLE provider_profiles");
        await tx.execute(
          "ALTER TABLE provider_profiles_new RENAME TO provider_profiles"
        );
        await tx.execute(
          "CREATE INDEX IF NOT EXISTS idx_provider_dispatch ON provider_profiles(category, status, is_available)"
        );
      });
    } finally {
      await client.execute("PRAGMA foreign_keys = ON");
    }
  } else {
    const missingColumnStatements: Array<[string, string]> = [
      ["phone", "ALTER TABLE provider_profiles ADD COLUMN phone TEXT NOT NULL DEFAULT ''"],
      ["experience_years", "ALTER TABLE provider_profiles ADD COLUMN experience_years INTEGER NOT NULL DEFAULT 0"],
      ["service_area_note", "ALTER TABLE provider_profiles ADD COLUMN service_area_note TEXT NOT NULL DEFAULT ''"],
      ["id_card_photo_url", "ALTER TABLE provider_profiles ADD COLUMN id_card_photo_url TEXT"],
      ["portfolio_photo_url", "ALTER TABLE provider_profiles ADD COLUMN portfolio_photo_url TEXT"],
      ["rejection_reason", "ALTER TABLE provider_profiles ADD COLUMN rejection_reason TEXT"],
      ["submitted_at", "ALTER TABLE provider_profiles ADD COLUMN submitted_at TEXT NOT NULL DEFAULT ''"],
      ["reviewed_at", "ALTER TABLE provider_profiles ADD COLUMN reviewed_at TEXT"],
      ["reviewed_by", "ALTER TABLE provider_profiles ADD COLUMN reviewed_by TEXT"],
    ];
    for (const [col, stmt] of missingColumnStatements) {
      if (!hasCol(col)) {
        await client.execute(stmt);
      }
    }
  }
}

async function ensureLatestSchema(client: DbClient): Promise<void> {
  if (globalForDb.__beresmiSchemaVersion === SCHEMA_MIGRATION_VERSION) {
    return;
  }

  if (!globalForDb.__beresmiMigrationPromise) {
    globalForDb.__beresmiMigrationPromise = (async () => {
      if (client.dialect === "postgres") {
        await migratePostgresSchema(client);
      } else {
        await migrateSqliteSchema(client);
      }
      globalForDb.__beresmiSchemaVersion = SCHEMA_MIGRATION_VERSION;
    })().finally(() => {
      globalForDb.__beresmiMigrationPromise = undefined;
    });
  }

  await globalForDb.__beresmiMigrationPromise;
}

export async function getDb(): Promise<DbClient> {
  if (globalForDb.__beresmiDbClient) {
    await ensureLatestSchema(globalForDb.__beresmiDbClient);
    return globalForDb.__beresmiDbClient;
  }

  if (!globalForDb.__beresmiInitPromise) {
    const pgConn = getPostgresConnectionString();
    globalForDb.__beresmiInitPromise = (
      pgConn ? createPostgresClient(pgConn) : createSqliteClient()
    )
      .then(async (client) => {
        await ensureLatestSchema(client);
        globalForDb.__beresmiDbClient = client;
        return client;
      })
      .catch((err) => {
        globalForDb.__beresmiInitPromise = undefined;
        throw err;
      });
  }

  const client = await globalForDb.__beresmiInitPromise;
  await ensureLatestSchema(client);
  return client;
}
