const form = document.querySelector("#register-form");
const status = document.querySelector("#status");
const result = document.querySelector("#result");
const identityId = document.querySelector("#identity-id");
const downloadKey = document.querySelector("#download-key");

let privateKeyForDownload = null;
let registeredDigiprint = null;

function toBase64Url(buffer) {
  return btoa(String.fromCharCode(...new Uint8Array(buffer)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  status.textContent = "Generating an Ed25519 key pair...";

  try {
    const displayName = document.querySelector("#display-name").value.trim();
    const keyPair = await crypto.subtle.generateKey(
      { name: "Ed25519", namedCurve: "Ed25519" },
      true,
      ["sign", "verify"],
    );
    const publicKey = await crypto.subtle.exportKey("jwk", keyPair.publicKey);
    privateKeyForDownload = await crypto.subtle.exportKey("jwk", keyPair.privateKey);

    const registrationMessage =
      `digiskye:v1|register|${publicKey.x}|${displayName}`;
    const registrationSignature = await crypto.subtle.sign(
      { name: "Ed25519" },
      keyPair.privateKey,
      new TextEncoder().encode(registrationMessage),
    );

    const registration = await fetch("/api/register", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        displayName,
        publicKey,
        signature: toBase64Url(registrationSignature),
      }),
    });
    const registrationBody = await registration.json();

    if (!registration.ok) {
      throw new Error(registrationBody.error ?? "Registration failed");
    }

    registeredDigiprint = registrationBody.id;
    identityId.textContent = registeredDigiprint;
    result.hidden = false;
    status.textContent = "Identity registered. Requesting a server challenge...";

    const challengeResponse = await fetch("/api/challenge", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: registeredDigiprint }),
    });
    const challengeBody = await challengeResponse.json();
    if (!challengeResponse.ok) {
      throw new Error(challengeBody.error ?? "Could not create challenge");
    }

    const signature = await crypto.subtle.sign(
      { name: "Ed25519" },
      keyPair.privateKey,
      new TextEncoder().encode(
        `digiskye:v1|login|${registeredDigiprint}|${challengeBody.challenge}`,
      ),
    );
    const signatureText = toBase64Url(signature);

    const verifyResponse = await fetch("/api/verify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        id: registeredDigiprint,
        challenge: challengeBody.challenge,
        signature: signatureText,
      }),
    });
    const verifyBody = await verifyResponse.json();

    if (!verifyResponse.ok || !verifyBody.verified) {
      throw new Error(verifyBody.error ?? "Signature verification failed");
    }

    status.textContent = "Verified: server-side Ed25519 signature check passed.";
  } catch (error) {
    status.textContent = error instanceof Error ? error.message : "Registration failed";
  }
});

downloadKey.addEventListener("click", () => {
  if (!privateKeyForDownload || !registeredDigiprint) {
    return;
  }

  const blob = new Blob(
    [JSON.stringify({ id: registeredDigiprint, privateKey: privateKeyForDownload }, null, 2)],
    { type: "application/json" },
  );
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${registeredDigiprint}-private-key.json`;
  link.click();
  URL.revokeObjectURL(url);
});
