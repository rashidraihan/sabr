// Optional password lock for backup files (AES-GCM, key derived from the password).
// The password is never stored; without it the file can't be opened.

export type LockedBackup = {
  app: "sabr";
  locked: true;
  salt: string;
  iv: string;
  data: string;
};

const ITERATIONS = 200_000;

function toB64(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000)
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

function fromB64(b64: string): Uint8Array<ArrayBuffer> {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function deriveKey(password: string, salt: Uint8Array<ArrayBuffer>) {
  const base = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: ITERATIONS, hash: "SHA-256" },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export function isLocked(value: unknown): value is LockedBackup {
  return !!value && typeof value === "object" && (value as Partial<LockedBackup>).locked === true;
}

export async function lockText(text: string, password: string): Promise<LockedBackup> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt);
  const data = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    new TextEncoder().encode(text),
  );
  return {
    app: "sabr",
    locked: true,
    salt: toB64(salt),
    iv: toB64(iv),
    data: toB64(new Uint8Array(data)),
  };
}

export async function unlockText(box: LockedBackup, password: string): Promise<string> {
  try {
    const key = await deriveKey(password, fromB64(box.salt));
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: fromB64(box.iv) },
      key,
      fromB64(box.data),
    );
    return new TextDecoder().decode(plain);
  } catch {
    throw new Error("Wrong password");
  }
}
