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

test("connections default to deny and support pause block and revoke", () => {
  const store = new IdentityStore(":memory:");
  store.add({
    id: "DGP-OWNER-TEST-ONE",
    displayName: "Owner",
    publicKey: { kty: "OKP", crv: "Ed25519", x: "A".repeat(43) },
    createdAt: "2026-01-01T00:00:00.000Z",
  });
  store.add({
    id: "DGP-PEER-TEST-TWO",
    displayName: "Peer",
    publicKey: { kty: "OKP", crv: "Ed25519", x: "B".repeat(43) },
    createdAt: "2026-01-01T00:00:00.000Z",
  });

  const connectionId = store.createConnection("DGP-OWNER-TEST-ONE", "DGP-PEER-TEST-TWO");
  assert.equal(store.isPermissionAllowed(connectionId, "messages"), false);
  assert.equal(store.setPermission(connectionId, "messages", true), true);
  assert.equal(store.isPermissionAllowed(connectionId, "messages"), false);

  assert.equal(store.setConnectionStatus(connectionId, "approved"), true);
  assert.equal(store.isPermissionAllowed(connectionId, "messages"), true);
  assert.equal(store.setConnectionStatus(connectionId, "paused"), true);
  assert.equal(store.isPermissionAllowed(connectionId, "messages"), false);
  assert.equal(store.setConnectionStatus(connectionId, "blocked"), true);
  assert.equal(store.isPermissionAllowed(connectionId, "messages"), false);
  assert.equal(store.setConnectionStatus(connectionId, "revoked"), true);
  assert.equal(store.isPermissionAllowed(connectionId, "messages"), false);
});

test("invitations are scoped to an owner and expire", () => {
  const store = new IdentityStore(":memory:");
  store.add({
    id: "DGP-INVI-TATION-X",
    displayName: "Invite owner",
    publicKey: { kty: "OKP", crv: "Ed25519", x: "C".repeat(43) },
    createdAt: "2026-01-01T00:00:00.000Z",
  });

  const token = store.createInvitation("DGP-INVI-TATION-X");
  assert.equal(store.getInvitation(token)?.ownerId, "DGP-INVI-TATION-X");

  const expired = store.createInvitation("DGP-INVI-TATION-X", -1);
  assert.equal(store.getInvitation(expired), undefined);
});

test("vault items stay encrypted and can be listed only by owner", () => {
  const store = new IdentityStore(":memory:");
  const id = store.addVaultItem({
    ownerId: "DGP-VAUL-TOWN-ER01",
    itemType: "note",
    ciphertext: "ciphertext-only",
    iv: "initialization-vector",
    kdfSalt: "salt",
    kdfIterations: 210_000,
  });
  assert.ok(id);
  assert.equal(store.getVaultItems("DGP-VAUL-TOWN-ER01")[0].ciphertext, "ciphertext-only");
  assert.equal(store.getVaultItems("DGP-OTHER-OWNER").length, 0);
});

test("audit events are persisted and visible to the related identity", () => {
  const store = new IdentityStore(":memory:");
  store.addAuditEvent({
    actorId: "DGP-AUDI-TOR-ONE",
    action: "identity.registered",
  });
  store.addAuditEvent({
    actorId: "DGP-PEER-TEST-TWO",
    action: "connection.requested",
    targetId: "DGP-AUDI-TOR-ONE",
    details: { connectionId: "connection-one" },
  });

  const events = store.getAuditEvents("DGP-AUDI-TOR-ONE");
  assert.equal(events.length, 2);
  const connectionEvent = events.find((event) => event.action === "connection.requested");
  assert.equal(connectionEvent?.details.connectionId, "connection-one");
  store.close();
});
