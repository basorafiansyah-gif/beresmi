-- Migrasi Supabase PostgreSQL v3: Role Admin & Verifikasi Pendaftaran Penyedia Jasa
-- Jalankan script ini di Supabase SQL Editor (aman dijalankan ulang / idempotent).

-- 1. Pastikan kolom photo_url pada service_requests tersedia
ALTER TABLE service_requests ADD COLUMN IF NOT EXISTS photo_url TEXT;

-- 2. Perbarui constraint role pada tabel users agar mendukung 'admin' (dan tetap kompatibel dengan 'superadmin')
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

-- 3. Perbarui constraint status pada provider_profiles agar mendukung 'pending' & 'rejected'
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

-- 4. Tambahkan kolom verifikasi pendaftaran penyedia jasa
ALTER TABLE provider_profiles ADD COLUMN IF NOT EXISTS phone TEXT NOT NULL DEFAULT '';
ALTER TABLE provider_profiles ADD COLUMN IF NOT EXISTS experience_years INTEGER NOT NULL DEFAULT 0;
ALTER TABLE provider_profiles ADD COLUMN IF NOT EXISTS service_area_note TEXT NOT NULL DEFAULT '';
ALTER TABLE provider_profiles ADD COLUMN IF NOT EXISTS id_card_photo_url TEXT;
ALTER TABLE provider_profiles ADD COLUMN IF NOT EXISTS portfolio_photo_url TEXT;
ALTER TABLE provider_profiles ADD COLUMN IF NOT EXISTS rejection_reason TEXT;
ALTER TABLE provider_profiles ADD COLUMN IF NOT EXISTS submitted_at TEXT NOT NULL DEFAULT '';
ALTER TABLE provider_profiles ADD COLUMN IF NOT EXISTS reviewed_at TEXT;
ALTER TABLE provider_profiles ADD COLUMN IF NOT EXISTS reviewed_by TEXT;

-- 5. Isi submitted_at untuk data lama yang masih kosong
UPDATE provider_profiles
SET submitted_at = updated_at
WHERE submitted_at = '' OR submitted_at IS NULL;

-- 6. Opsional: Ubah role akun admin@beresmi.id menjadi 'admin' (baik 'admin' maupun 'superadmin' sudah diizinkan masuk /admin)
UPDATE users
SET role = 'admin'
WHERE email = 'admin@beresmi.id';
