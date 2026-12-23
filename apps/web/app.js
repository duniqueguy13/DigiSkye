const form = document.querySelector("#register-form");
const status = document.querySelector("#status");
const result = document.querySelector("#result");
const identityId = document.querySelector("#identity-id");
const downloadKey = document.querySelector("#download-key");

let privateKeyForDownload = null;
let registeredDigiprint = null;
let activeConnectionId = null;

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

document.querySelector("#create-invitation").addEventListener("click", async () => {
  const response = await fetch("/api/invitations", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{}",
  });
  const body = await response.json();
  if (!response.ok) {
    document.querySelector("#invitation-link").textContent =
      body.error ?? "Could not create an invitation";
    return;
  }

  document.querySelector("#invitation-link").textContent = body.link;
  const qr = document.querySelector("#invitation-qr");
  qr.src = `/api/invitations/${encodeURIComponent(body.token)}/qr`;
  qr.hidden = false;
});

document.querySelector("#connection-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const value = document.querySelector("#peer-id").value.trim();
  const isInvitation = value.length > 20 && !value.startsWith("DGP-");
  const response = await fetch("/api/connections", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(isInvitation ? { invitationToken: value } : { peerId: value }),
  });
  const body = await response.json();
  if (!response.ok) {
    document.querySelector("#connection-status").textContent =
      body.error ?? "Could not request the connection";
    return;
  }

  activeConnectionId = body.id;
  document.querySelector("#connection-status").textContent =
    `Connection ${body.id} is pending.`;
  document.querySelector("#connection-controls").hidden = false;
});

document.querySelector("#connection-controls").addEventListener("click", async (event) => {
  if (!activeConnectionId) return;
  if (event.target.matches("[data-status]")) {
    const status = event.target.dataset.status;
    const response = await fetch(`/api/connections/${activeConnectionId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const body = await response.json();
    document.querySelector("#connection-status").textContent =
      response.ok ? `Connection status: ${body.status}` : body.error;
  }
});

async function setPermission(allowed) {
  if (!activeConnectionId) return;
  const capability = document.querySelector("#permission-capability").value;
  const response = await fetch(
    `/api/connections/${activeConnectionId}/permissions`,
    {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ capability, allowed }),
    },
  );
  const body = await response.json();
  document.querySelector("#connection-status").textContent =
    response.ok ? `${capability} permission: ${allowed ? "allowed" : "denied"}` : body.error;
}

document.querySelector("#allow-permission").addEventListener("click", () => setPermission(true));
document.querySelector("#deny-permission").addEventListener("click", () => setPermission(false));
