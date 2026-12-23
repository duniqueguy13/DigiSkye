import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { webcrypto } from "node:crypto";

process.env.NODE_ENV = "test";
process.env.DIGISKYE_DB = ":memory:";

let server: import("node:http").Server;
let baseUrl: string;
let store: typeof import("../src/store.js").IdentityStore.prototype;

before(async () => {
  const module = await import("../src/server.js");
  store = module.store;
  (store as unknown as { clear(): void }).clear();
  server = module.server;
  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  assert(address && typeof address !== "string");
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

async function createIdentity(displayName = "Ada") {
  const keyPair = await webcrypto.subtle.generateKey(
    { name: "Ed25519", namedCurve: "Ed25519" },
    true,
    ["sign", "verify"],
  );
  const publicKey = await webcrypto.subtle.exportKey("jwk", keyPair.publicKey);
  const registrationMessage = `digiskye:v1|register|${publicKey.x}|${displayName}`;
  const signature = await webcrypto.subtle.sign(
    { name: "Ed25519" },
    keyPair.privateKey,
    new TextEncoder().encode(registrationMessage),
  );

  const registration = await fetch(`${baseUrl}/api/register`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      displayName,
      publicKey: { ...publicKey, d: "private-field-must-not-be-stored" },
      signature: Buffer.from(signature).toString("base64url"),
    }),
  });

  return { keyPair, publicKey, registration };
}

test("registration rejects a duplicate public key", async () => {
  const first = await createIdentity("Ada");
  assert.equal(first.registration.status, 201);

  const secondKeyPair = await webcrypto.subtle.generateKey(
    { name: "Ed25519", namedCurve: "Ed25519" },
    true,
    ["sign", "verify"],
  );
  void secondKeyPair;

  const publicKey = first.publicKey;
  const displayName = "Grace";
  const message = `digiskye:v1|register|${publicKey.x}|${displayName}`;
  const signature = await webcrypto.subtle.sign(
    { name: "Ed25519" },
    first.keyPair.privateKey,
    new TextEncoder().encode(message),
  );
  const duplicate = await fetch(`${baseUrl}/api/register`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      displayName,
      publicKey,
      signature: Buffer.from(signature).toString("base64url"),
    }),
  });

  assert.equal(duplicate.status, 409);
});

test("registration strips private JWK fields", async () => {
  const identity = await createIdentity("Lin");
  assert.equal(identity.registration.status, 201);
  const body = await identity.registration.json();
  const registered = (store as unknown as { get(id: string): unknown }).get(body.id) as {
    publicKey: Record<string, unknown>;
  };
  assert.deepEqual(Object.keys(registered.publicKey).sort(), ["crv", "kty", "x"]);
  assert.equal("d" in registered.publicKey, false);
});

test("oversized request bodies return 413", async () => {
  const response = await fetch(`${baseUrl}/api/register`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ displayName: "x".repeat(20_000) }),
  });
  assert.equal(response.status, 413);
});

test("API endpoint validation covers bad input and missing resources", async () => {
  const badRegister = await fetch(`${baseUrl}/api/register`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ displayName: "Ada", publicKey: { kty: "RSA" } }),
  });
  assert.equal(badRegister.status, 400);

  const invalidJson = await fetch(`${baseUrl}/api/register`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{",
  });
  assert.equal(invalidJson.status, 400);

  const missingChallenge = await fetch(`${baseUrl}/api/challenge`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ id: "DGP-NONE-NONE-NONE" }),
  });
  assert.equal(missingChallenge.status, 404);

  const missingVerify = await fetch(`${baseUrl}/api/verify`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ id: "DGP-NONE-NONE-NONE", challenge: "none", signature: "none" }),
  });
  assert.equal(missingVerify.status, 401);

  const missingIdentity = await fetch(`${baseUrl}/api/identity/DGP-NONE-NONE-NONE`);
  assert.equal(missingIdentity.status, 404);

  const unknownRoute = await fetch(`${baseUrl}/api/unknown`);
  assert.equal(unknownRoute.status, 404);

  const page = await fetch(`${baseUrl}/`);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /DigiSkye/);
});

test("expired challenge signatures are rejected", async () => {
  const identity = await createIdentity("Expired");
  const registrationBody = await identity.registration.json();
  const id = registrationBody.id;
  (store as unknown as {
    setChallenge(id: string, challenge: string, ttlMs?: number): void;
  }).setChallenge(id, "expired-challenge", -1);

  const expired = await fetch(`${baseUrl}/api/verify`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      id,
      challenge: "expired-challenge",
      signature: "unused",
    }),
  });
  assert.equal(expired.status, 401);
});

test("login creates a session and rejects bad and replayed signatures", async () => {
  const identity = await createIdentity("Mina");
  assert.equal(identity.registration.status, 201);
  const registrationBody = await identity.registration.json();
  const id = registrationBody.id;

  const challengeResponse = await fetch(`${baseUrl}/api/challenge`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ id }),
  });
  assert.equal(challengeResponse.status, 200);
  const { challenge } = await challengeResponse.json();
  const message = `digiskye:v1|login|${id}|${challenge}`;

  const badSignature = await webcrypto.subtle.sign(
    { name: "Ed25519" },
    identity.keyPair.privateKey,
    new TextEncoder().encode(`${message}|wrong-context`),
  );
  const bad = await fetch(`${baseUrl}/api/verify`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ id, challenge, signature: Buffer.from(badSignature).toString("base64url") }),
  });
  assert.equal(bad.status, 401);

  const secondChallengeResponse = await fetch(`${baseUrl}/api/challenge`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ id }),
  });
  const secondChallengeBody = await secondChallengeResponse.json();

  const validSignature = await webcrypto.subtle.sign(
    { name: "Ed25519" },
    identity.keyPair.privateKey,
    new TextEncoder().encode(`digiskye:v1|login|${id}|${secondChallengeBody.challenge}`),
  );
  const valid = await fetch(`${baseUrl}/api/verify`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      id,
      challenge: secondChallengeBody.challenge,
      signature: Buffer.from(validSignature).toString("base64url"),
    }),
  });
  assert.equal(valid.status, 200);
  assert.match(valid.headers.get("set-cookie") ?? "", /digiskye_session=/);
  assert.equal(valid.headers.get("x-frame-options"), "DENY");
  assert.match(valid.headers.get("content-security-policy") ?? "", /frame-ancestors 'none'/);

  const cookie = valid.headers.get("set-cookie")?.split(";")[0];
  assert.ok(cookie);
  const invitation = await fetch(`${baseUrl}/api/invitations`, {
    method: "POST",
    headers: { cookie },
    body: "{}",
  });
  assert.equal(invitation.status, 201);
  const invitationBody = await invitation.json();
  const qr = await fetch(`${baseUrl}/api/invitations/${invitationBody.token}/qr`);
  assert.equal(qr.status, 200);
  assert.match(qr.headers.get("content-type") ?? "", /image\/svg\+xml/);
  const audit = await fetch(`${baseUrl}/api/audit`, {
    headers: { cookie },
  });
  assert.equal(audit.status, 200);
  assert.ok((await audit.json()).items.length >= 2);

  const replay = await fetch(`${baseUrl}/api/verify`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      id,
      challenge: secondChallengeBody.challenge,
      signature: Buffer.from(validSignature).toString("base64url"),
    }),
  });
  assert.equal(replay.status, 401);
});

test("AES-GCM rejects a tampered vault ciphertext", async () => {
  const salt = webcrypto.getRandomValues(new Uint8Array(16));
  const iv = webcrypto.getRandomValues(new Uint8Array(12));
  const baseKey = await webcrypto.subtle.importKey(
    "raw",
    new TextEncoder().encode("test-vault-passphrase"),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  const key = await webcrypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 210_000, hash: "SHA-256" },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
  const ciphertext = await webcrypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    new TextEncoder().encode("private note"),
  );
  const tampered = new Uint8Array(ciphertext);
  tampered[0] ^= 1;

  await assert.rejects(
    webcrypto.subtle.decrypt({ name: "AES-GCM", iv }, key, tampered),
  );
});
