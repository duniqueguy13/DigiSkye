export const DskyPayloadTypes = {
  "digiprint-key-backup": 1,
  "vault-export": 2,
  "contact-card": 3,
};

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

function concat(...parts) {
  const size = parts.reduce((sum, part) => sum + part.byteLength, 0);
  const result = new Uint8Array(size);
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.byteLength;
  }
  return result;
}

async function deriveKey(passphrase, salt, iterations) {
  const baseKey = await crypto.subtle.importKey(
    "raw",
    textEncoder.encode(passphrase),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations, hash: "SHA-256" },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export async function encodeDsky(passphrase, payloadType, plaintext, iterations = 210_000) {
  if (passphrase.length < 12) throw new Error("Passphrase must contain at least 12 characters");
  const payloadTypeId = DskyPayloadTypes[payloadType];
  if (!payloadTypeId) throw new Error("Unknown DigiSkye payload type");

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(passphrase, salt, iterations);
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plaintext),
  );

  const fixed = new Uint8Array(10);
  fixed[0] = 1;
  fixed[1] = payloadTypeId;
  fixed[2] = 1;
  new DataView(fixed.buffer).setUint16(3, salt.byteLength, false);
  new DataView(fixed.buffer).setUint32(5, iterations, false);
  fixed[9] = iv.byteLength;
  const ciphertextLength = new Uint8Array(4);
  new DataView(ciphertextLength.buffer).setUint32(0, ciphertext.byteLength, false);

  return concat(
    textEncoder.encode("DSKY"),
    fixed,
    salt,
    iv,
    ciphertextLength,
    ciphertext,
  );
}

export async function decodeDsky(passphrase, encoded) {
  if (encoded.byteLength < 34 || textDecoder.decode(encoded.slice(0, 4)) !== "DSKY") {
    throw new Error("Invalid DigiSkye file");
  }
  if (encoded[4] !== 1) throw new Error("Unsupported DigiSkye file version");

  const payloadTypeId = encoded[5];
  const payloadType = Object.entries(DskyPayloadTypes).find(([, id]) => id === payloadTypeId)?.[0];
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
    const plaintext = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, ciphertext);
    return { payloadType, plaintext: new Uint8Array(plaintext) };
  } catch {
    throw new Error("Incorrect passphrase or tampered DigiSkye file");
  }
}
