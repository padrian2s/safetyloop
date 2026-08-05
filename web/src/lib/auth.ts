import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { prisma } from "./db";

/** promisify() cannot express scrypt's options overload, so wrap it by hand. */
function scryptAsync(
  password: string,
  salt: string,
  keylen: number,
  options: { N: number; r: number; p: number; maxmem: number },
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, keylen, options, (err, derived) =>
      err ? reject(err) : resolve(derived),
    );
  });
}

/**
 * Password hashing.
 *
 * scrypt ships with Node, so this adds no dependency and no native build step.
 * Parameters follow the OWASP baseline (N=2^15, r=8, p=1). If this ever moves to
 * a high-traffic deployment, argon2id is the upgrade — the stored format is
 * prefixed so a migration can tell old hashes from new ones.
 */
const SCRYPT_N = 32768;
const SCRYPT_r = 8;
const SCRYPT_p = 1;
const KEY_LEN = 64;

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const key = await scryptAsync(password, salt, KEY_LEN, {
    N: SCRYPT_N,
    r: SCRYPT_r,
    p: SCRYPT_p,
    maxmem: 128 * SCRYPT_N * SCRYPT_r * 2,
  });
  return `scrypt$${salt}$${key.toString("hex")}`;
}

export async function verifyPassword(
  password: string,
  stored: string,
): Promise<boolean> {
  const parts = stored.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, expectedHex] = parts;

  try {
    const key = await scryptAsync(password, salt, KEY_LEN, {
      N: SCRYPT_N,
      r: SCRYPT_r,
      p: SCRYPT_p,
      maxmem: 128 * SCRYPT_N * SCRYPT_r * 2,
    });
    const expected = Buffer.from(expectedHex, "hex");
    // Constant-time: a length mismatch must not short-circuit either.
    if (expected.length !== key.length) return false;
    return timingSafeEqual(key, expected);
  } catch {
    return false;
  }
}

// ------------------------------------------------------------------ sessions

export const SESSION_COOKIE = "sl_session";
export const SESSION_DAYS = 30;

export function newSessionToken(): string {
  return randomBytes(32).toString("base64url");
}

export async function createSession(userId: string, userAgent = "") {
  const token = newSessionToken();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400_000);

  await prisma.session.create({
    data: { token, userId, expiresAt, userAgent: userAgent.slice(0, 180) },
  });

  // Opportunistic cleanup so the table does not grow without bound. Cheap, and
  // avoids needing a scheduled job for something this trivial.
  await prisma.session
    .deleteMany({ where: { expiresAt: { lt: new Date() } } })
    .catch(() => undefined);

  return { token, expiresAt };
}

export async function destroySession(token: string) {
  await prisma.session.deleteMany({ where: { token } });
}

export async function destroyAllSessions(userId: string) {
  await prisma.session.deleteMany({ where: { userId } });
}

// ------------------------------------------------------------------ validation

export interface CredentialProblem {
  field: "username" | "password" | "name" | "email";
  message: string;
}

export function validateUsername(username: string): CredentialProblem | null {
  const value = username.trim();
  if (value.length < 3)
    return { field: "username", message: "Numele de utilizator are minim 3 caractere" };
  if (value.length > 32)
    return { field: "username", message: "Numele de utilizator are maxim 32 de caractere" };
  if (!/^[a-z0-9._-]+$/i.test(value))
    return {
      field: "username",
      message: "Folosește doar litere, cifre, punct, liniuță sau underscore",
    };
  return null;
}

/**
 * Deliberately permissive: the seeded demo accounts are admin/admin and friends,
 * and rejecting them would make the requested logins impossible. A real
 * deployment should raise the floor here — see README.
 */
export function validatePassword(password: string): CredentialProblem | null {
  if (password.length < 4)
    return { field: "password", message: "Parola are minim 4 caractere" };
  if (password.length > 128)
    return { field: "password", message: "Parola are maxim 128 de caractere" };
  return null;
}

export function normalizeUsername(username: string): string {
  return username.trim().toLowerCase();
}
