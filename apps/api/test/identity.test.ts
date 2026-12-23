import assert from "node:assert/strict";
import { test } from "node:test";
import { generateDigiskyeId } from "../src/identity.js";
import { IdentityStore } from "../src/store.js";

test("generates unique DigiSkye IDs with the expected format", () => {
  const ids = new Set(Array.from({ length: 100 }, () => generateDigiskyeId()));
  assert.equal(ids.size, 100);

  for (const id of ids) {
    assert.match(id, /^DSK-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  }
});

test("a challenge can only be consumed once", () => {
  const store = new IdentityStore();
  store.setChallenge("DSK-TEST-TEST-TEST", "challenge-one");

  assert.equal(store.consumeChallenge("DSK-TEST-TEST-TEST", "challenge-one"), true);
  assert.equal(store.consumeChallenge("DSK-TEST-TEST-TEST", "challenge-one"), false);
});

test("an expired challenge is rejected", () => {
  const store = new IdentityStore();
  store.setChallenge("DSK-TEST-TEST-TEST", "challenge-one", -1);

  assert.equal(store.consumeChallenge("DSK-TEST-TEST-TEST", "challenge-one"), false);
});
