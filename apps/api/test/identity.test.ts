import assert from "node:assert/strict";
import { test } from "node:test";
import { generateDigiprint } from "../src/identity.js";
import { IdentityStore } from "../src/store.js";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

test("generates unique Digiprints with the expected format", () => {
  const ids = new Set(Array.from({ length: 100 }, () => generateDigiprint()));
  assert.equal(ids.size, 100);

  for (const id of ids) {
    assert.match(id, /^DGP-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  }
});

test("a challenge can only be consumed once", () => {
  const store = new IdentityStore();
  store.setChallenge("DGP-TEST-TEST-TEST", "challenge-one");

  assert.equal(store.consumeChallenge("DGP-TEST-TEST-TEST", "challenge-one"), true);
  assert.equal(store.consumeChallenge("DGP-TEST-TEST-TEST", "challenge-one"), false);
});

test("an expired challenge is rejected", () => {
  const store = new IdentityStore();
  store.setChallenge("DGP-TEST-TEST-TEST", "challenge-one", -1);

  assert.equal(store.consumeChallenge("DGP-TEST-TEST-TEST", "challenge-one"), false);
});

test("multiple challenges remain independently usable", () => {
  const store = new IdentityStore();
  store.setChallenge("DGP-TEST-TEST-TEST", "challenge-one");
  store.setChallenge("DGP-TEST-TEST-TEST", "challenge-two");

  assert.equal(store.consumeChallenge("DGP-TEST-TEST-TEST", "challenge-one"), true);
  assert.equal(store.consumeChallenge("DGP-TEST-TEST-TEST", "challenge-two"), true);
});

test("SQLite data survives an IdentityStore restart", () => {
  const directory = mkdtempSync(path.join(tmpdir(), "digiskye-"));
  const database = path.join(directory, "identity.db");
  const first = new IdentityStore(database);
  first.add({
    id: "DGP-PERS-IST-ENCE",
    displayName: "Persistent",
    publicKey: { kty: "OKP", crv: "Ed25519", x: "A".repeat(43) },
    createdAt: "2026-01-01T00:00:00.000Z",
  });
  first.close();

  const restarted = new IdentityStore(database);
  assert.equal(restarted.get("DGP-PERS-IST-ENCE")?.displayName, "Persistent");
  restarted.close();
});
