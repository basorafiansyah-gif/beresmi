import crypto from "node:crypto";

export const MAX_PASSWORD_LENGTH = 128;

const SCRYPT_OPTIONS: crypto.ScryptOptions = {
  N: 16384,
  r: 8,
  p: 1,
};

function scryptAsync(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, 64, SCRYPT_OPTIONS, (err, derivedKey) => {
      if (err) reject(err);
      else resolve(derivedKey);
    });
  });
}

export function hashPasswordSync(password: string): string {
  if (password.length > MAX_PASSWORD_LENGTH) {
    throw new Error("Kata sandi melebihi batas panjang maksimum.");
  }
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto
    .scryptSync(password, salt, 64, SCRYPT_OPTIONS)
    .toString("hex");
  return `${salt}:${derived}`;
}

export async function hashPassword(password: string): Promise<string> {
  if (password.length > MAX_PASSWORD_LENGTH) {
    throw new Error("Kata sandi melebihi batas panjang maksimum.");
  }
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = (await scryptAsync(password, salt)).toString("hex");
  return `${salt}:${derived}`;
}

export async function verifyPassword(
  password: string,
  storedHash: string
): Promise<boolean> {
  if (!password || password.length > MAX_PASSWORD_LENGTH) {
    return false;
  }
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;

  const expected = Buffer.from(keyHex, "hex");
  const actual = await scryptAsync(password, salt);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

// Precomputed dummy hash used to equalize login latency when email does not exist
export const DUMMY_PASSWORD_HASH =
  "00112233445566778899aabbccddeeff:" + "00".repeat(64);
