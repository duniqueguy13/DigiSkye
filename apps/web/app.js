import { encodeDsky, decodeDsky } from "./dsky.js";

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

downloadKey.addEventListener("click", async () => {
  if (!privateKeyForDownload || !registeredDigiprint) {
    return;
  }
  const passphrase = document.querySelector("#backup-passphrase").value;
  if (passphrase.length < 12) {
    status.textContent = "Use a backup passphrase of at least 12 characters.";
    return;
  }

  const plaintext = new TextEncoder().encode(
    JSON.stringify({ id: registeredDigiprint, privateKey: privateKeyForDownload }),
  );
  const encoded = await encodeDsky(passphrase, "digiprint-key-backup", plaintext);
  const blob = new Blob([encoded], { type: "application/vnd.digiskye+dsky" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${registeredDigiprint}.dsky`;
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

async function deriveVaultKey(passphrase, salt, iterations) {
  const baseKey = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(passphrase),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt,
      iterations,
      hash: "SHA-256",
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

function fromBase64Url(value) {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  return Uint8Array.from(atob(base64 + padding), (character) => character.charCodeAt(0));
}

document.querySelector("#vault-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const passphrase = document.querySelector("#vault-passphrase").value;
  if (passphrase.length < 12) {
    document.querySelector("#connection-status").textContent =
      "Use a vault passphrase of at least 12 characters.";
    return;
  }

  try {
    const iterations = 210_000;
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveVaultKey(passphrase, salt, iterations);
    const plaintext = new TextEncoder().encode(
      document.querySelector("#vault-content").value,
    );
    const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plaintext);
    const response = await fetch("/api/vault", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        itemType: document.querySelector("#vault-item-type").value,
        ciphertext: toBase64Url(encrypted),
        iv: toBase64Url(iv),
        kdfSalt: toBase64Url(salt),
        kdfIterations: iterations,
      }),
    });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error ?? "Could not save vault item");
    document.querySelector("#connection-status").textContent =
      "Encrypted vault item saved.";
  } catch (error) {
    document.querySelector("#connection-status").textContent =
      error instanceof Error ? error.message : "Could not save vault item";
  }
});

document.querySelector("#load-vault").addEventListener("click", async () => {
  const passphrase = document.querySelector("#vault-passphrase").value;
  if (passphrase.length < 12) {
    document.querySelector("#connection-status").textContent =
      "Enter the vault passphrase first.";
    return;
  }

  const response = await fetch("/api/vault");
  const body = await response.json();
  if (!response.ok) {
    document.querySelector("#connection-status").textContent =
      body.error ?? "Could not load vault";
    return;
  }

  const list = document.querySelector("#vault-items");
  list.replaceChildren();
  for (const item of body.items) {
    try {
      const salt = fromBase64Url(item.kdfSalt);
      const iv = fromBase64Url(item.iv);
      const key = await deriveVaultKey(passphrase, salt, item.kdfIterations);
      const plaintext = await crypto.subtle.decrypt(
        { name: "AES-GCM", iv },
        key,
        fromBase64Url(item.ciphertext),
      );
      const entry = document.createElement("li");
      entry.textContent = `${item.itemType}: ${new TextDecoder().decode(plaintext)}`;
      list.append(entry);
    } catch {
      const entry = document.createElement("li");
      entry.textContent = `${item.itemType}: unable to decrypt`;
      list.append(entry);
    }
  }
});

document.querySelector("#export-vault").addEventListener("click", async () => {
  const passphrase = document.querySelector("#vault-passphrase").value;
  if (passphrase.length < 12) {
    document.querySelector("#connection-status").textContent =
      "Enter a vault passphrase of at least 12 characters.";
    return;
  }
  const response = await fetch("/api/vault");
  const body = await response.json();
  if (!response.ok) {
    document.querySelector("#connection-status").textContent =
      body.error ?? "Could not export vault";
    return;
  }
  const encoded = await encodeDsky(
    passphrase,
    "vault-export",
    new TextEncoder().encode(JSON.stringify(body.items)),
  );
  const url = URL.createObjectURL(new Blob([encoded], { type: "application/vnd.digiskye+dsky" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "digiskye-vault.dsky";
  link.click();
  URL.revokeObjectURL(url);
});

document.querySelector("#import-vault").addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  const passphrase = document.querySelector("#vault-passphrase").value;
  if (passphrase.length < 12) {
    document.querySelector("#connection-status").textContent =
      "Enter the vault passphrase before importing.";
    return;
  }
  try {
    const decoded = await decodeDsky(passphrase, new Uint8Array(await file.arrayBuffer()));
    if (decoded.payloadType !== "vault-export") {
      throw new Error("This .dsky file is not a vault export");
    }
    const items = JSON.parse(new TextDecoder().decode(decoded.plaintext));
    document.querySelector("#connection-status").textContent =
      `Imported vault export containing ${items.length} encrypted item(s).`;
  } catch (error) {
    document.querySelector("#connection-status").textContent =
      error instanceof Error ? error.message : "Could not import .dsky file";
  }
});

document.querySelector("#load-audit").addEventListener("click", async () => {
  const response = await fetch("/api/audit");
  const body = await response.json();
  const list = document.querySelector("#audit-items");
  list.replaceChildren();
  if (!response.ok) {
    const entry = document.createElement("li");
    entry.textContent = body.error ?? "Could not load account activity";
    list.append(entry);
    return;
  }
  if (body.items.length === 0) {
    const entry = document.createElement("li");
    entry.textContent = "No account activity recorded.";
    list.append(entry);
    return;
  }
  for (const item of body.items) {
    const entry = document.createElement("li");
    entry.textContent = `${item.action} — ${new Date(item.createdAt).toLocaleString()}`;
    list.append(entry);
  }
});
