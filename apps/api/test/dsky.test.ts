import assert from "node:assert/strict";
import { test } from "node:test";
import { decodeDsky, encodeDsky } from "../src/dsky.js";

test("DigiSkye files encode and decode their payload", async () => {
  const encoded = await encodeDsky(
    "a-long-test-passphrase",
    "digiprint-key-backup",
    new TextEncoder().encode("key backup data"),
    210_000,
  );

  assert.equal(new TextDecoder().decode(encoded.slice(0, 4)), "DSKY");
  assert.equal(encoded[4], 1);

  const decoded = await decodeDsky("a-long-test-passphrase", encoded);
  assert.equal(decoded.payloadType, "digiprint-key-backup");
  assert.equal(new TextDecoder().decode(decoded.plaintext), "key backup data");
});

test("DigiSkye files reject wrong passphrases and tampering", async () => {
  const encoded = await encodeDsky(
    "a-long-test-passphrase",
    "vault-export",
    new TextEncoder().encode("vault export"),
  );

  await assert.rejects(
    decodeDsky("wrong-passphrase-one", encoded),
    /Incorrect passphrase|tampered/,
  );

  const tampered = encoded.slice();
  tampered[tampered.length - 1] ^= 1;
  await assert.rejects(
    decodeDsky("a-long-test-passphrase", tampered),
    /Incorrect passphrase|tampered/,
  );
});

test("DigiSkye files reject unknown payload types", async () => {
  const encoded = await encodeDsky(
    "a-long-test-passphrase",
    "contact-card",
    new TextEncoder().encode("contact"),
  );
  const changed = encoded.slice();
  changed[5] = 99;
  await assert.rejects(decodeDsky("a-long-test-passphrase", changed), /Unknown|Invalid/);
});
