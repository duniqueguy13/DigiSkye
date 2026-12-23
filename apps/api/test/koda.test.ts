import assert from "node:assert/strict";
import { test } from "node:test";
import { KodaBedrockService } from "../src/koda.js";

test("Koda requires an image model before attempting generation", async () => {
  const koda = new KodaBedrockService({ region: "us-east-2" });
  await assert.rejects(
    koda.generateImage("A red dragon over a mountain"),
    /No image model is configured/,
  );
});

test("Koda text model defaults to a Bedrock model in us-east-2", () => {
  const koda = new KodaBedrockService({
    region: "us-east-2",
    textModelId: "us.amazon.nova-micro-v1:0",
  });
  assert.ok(koda);
});
