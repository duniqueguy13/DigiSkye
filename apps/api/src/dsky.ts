import { webcrypto } from "node:crypto";

export type DskyPayloadType = "digiprint-key-backup" | "vault-export" | "contact-card";

export const DSKY_PAYLOAD_TYPES: Record<DskyPayloadType, number> = {
  "digiprint-key-backup": 1,
  "vault-export": 2,
  "contact-card": 3,
};

const DSKY_VERSION = 1;
const DSKY_HEADER = "DSKY";
const DEFAULT_ITERATIONS = 210_000;

function concat(...parts: Uint8Array[]): Uint8Array {
  const length = parts.reduce((sum, part) => sum + part.byteLength, 0);
  const result = new Uint8Array(length);
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.byteLength;
  }
  return result;
}

async function deriveKey(passphrase: string, salt: Uint8Array, iterations: number) {
  const baseKey = await webcrypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(passphrase),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return webcrypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations, hash: "SHA-256" },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export async function encodeDsky(
  passphrase: string,
  payloadType: DskyPayloadType,
  plaintext: Uint8Array,
  iterations = DEFAULT_ITERATIONS,
): Promise<Uint8Array> {
  if (passphrase.length < 12) throw new Error("Passphrase must contain at least 12 characters");
  const salt = webcrypto.getRandomValues(new Uint8Array(16));
  const iv = webcrypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(passphrase, salt, iterations);
  const ciphertext = new Uint8Array(
    await webcrypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plaintext),
  );

  const header = new TextEncoder().encode(DSKY_HEADER);
  const fixed = new Uint8Array(10);
  fixed[0] = DSKY_VERSION;
  fixed[1] = DSKY_PAYLOAD_TYPES[payloadType];
  fixed[2] = 1;
  new DataView(fixed.buffer).setUint16(3, salt.byteLength, false);
  new DataView(fixed.buffer).setUint32(5, iterations, false);
  fixed[9] = iv.byteLength;
  const ciphertextLength = new Uint8Array(4);
  new DataView(ciphertextLength.buffer).setUint32(0, ciphertext.byteLength, false);

  return concat(
    header,
    fixed,
    salt,
    iv,
    ciphertextLength,
    ciphertext,
  );
}

export async function decodeDsky(
  passphrase: string,
  encoded: Uint8Array,
): Promise<{ payloadType: DskyPayloadType; plaintext: Uint8Array }> {
  if (encoded.byteLength < 34 || new TextDecoder().decode(encoded.slice(0, 4)) !== DSKY_HEADER) {
    throw new Error("Invalid DigiSkye file");
  }
  if (encoded[4] !== DSKY_VERSION) throw new Error("Unsupported DigiSkye file version");

  const payloadTypeId = encoded[5];
  const payloadType = Object.entries(DSKY_PAYLOAD_TYPES).find(([, id]) => id === payloadTypeId)?.[0] as
    | DskyPayloadType
    | undefined;
  if (!payloadType) throw new Error("Unknown DigiSkye payload type");
  if (encoded[6] !== 1) throw new Error("Unsupported DigiSkye KDF");

  const saltLength = new DataView(encoded.buffer, encoded.byteOffset + 7, 2).getUint16(0, false);
  const iterations = new DataView(encoded.buffer, encoded.byteOffset + 9, 4).getUint32(0, false);
  const ivLength = encoded[13];
  const ciphertextLengthOffset = 14 + saltLength + ivLength;
  const ciphertextLength = new DataView(
    encoded.buffer,
    encoded.byteOffset + ciphertextLengthOffset,
    4,
  ).getUint32(0, false);
  const saltStart = 14;
  const ivStart = saltStart + saltLength;
  const ciphertextStart = ciphertextLengthOffset + 4;

  if (encoded.byteLength !== ciphertextStart + ciphertextLength) {
    throw new Error("Invalid DigiSkye file length");
  }

  const salt = encoded.slice(saltStart, ivStart);
  const iv = encoded.slice(ivStart, ciphertextStart - 4);
  const ciphertext = encoded.slice(ciphertextStart);
  const key = await deriveKey(passphrase, salt, iterations);
  try {
    const plaintext = await webcrypto.subtle.decrypt({ name: "AES-GCM", iv }, key, ciphertext);
    return { payloadType, plaintext: new Uint8Array(plaintext) };
  } catch {
    throw new Error("Incorrect passphrase or tampered DigiSkye file");
  }
}
