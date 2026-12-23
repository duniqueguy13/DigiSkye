import { randomBytes, randomUUID } from "node:crypto";

export function generateDigiprint(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  const bytes = randomBytes(12);

  for (let index = 0; index < 12; index += 1) {
    suffix += alphabet[bytes[index] % alphabet.length];
  }

  return `DGP-${suffix.slice(0, 4)}-${suffix.slice(4, 8)}-${suffix.slice(8)}`;
}

export function createChallenge(): string {
  return randomUUID();
}
