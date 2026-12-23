import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { webcrypto } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createChallenge, generateDigiprint } from "./identity.js";
import { IdentityStore, type PublicKeyJson } from "./store.js";
import QRCode from "qrcode";

const port = Number(process.env.PORT ?? 3000);
export const store = new IdentityStore();
export class RequestTooLargeError extends Error {}

const DIGISKYE_CONTEXT = "digiskye:v1";
const rateWindows = new Map<string, { count: number; resetAt: number }>();

function applySecurityHeaders(response: ServerResponse): void {
  response.setHeader("content-type", "application/json");
  response.setHeader("cache-control", "no-store");
  response.setHeader("x-content-type-options", "nosniff");
  response.setHeader("x-frame-options", "DENY");
  response.setHeader("referrer-policy", "no-referrer");
  response.setHeader(
    "content-security-policy",
    "default-src 'self'; base-uri 'self'; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; img-src 'self' data:; script-src 'self'; style-src 'self'",
  );
}

function sendJson(response: ServerResponse, status: number, body: unknown): void {
  applySecurityHeaders(response);
  response.writeHead(status);
  response.end(JSON.stringify(body));
}

async function readJson(request: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let bytes = 0;
  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    bytes += buffer.byteLength;
    if (bytes > 16_384) {
      throw new RequestTooLargeError();
    }
    chunks.push(buffer);
  }

  const body = Buffer.concat(chunks).toString("utf8");
  return body ? JSON.parse(body) : {};
}

function isPublicKey(value: unknown): value is PublicKeyJson {
  if (!value || typeof value !== "object") {
    return false;
  }

  const key = value as Record<string, unknown>;
  if (key.kty !== "OKP" || key.crv !== "Ed25519" || typeof key.x !== "string") {
    return false;
  }

  try {
    const bytes = Buffer.from(key.x, "base64url");
    return bytes.byteLength === 32 && bytes.toString("base64url") === key.x;
  } catch {
    return false;
  }
}

function sanitizePublicKey(value: PublicKeyJson): PublicKeyJson {
  return { kty: "OKP", crv: "Ed25519", x: value.x };
}

async function verifySignature(
  publicKey: PublicKeyJson,
  signatureBase64Url: string,
  message: string,
): Promise<boolean> {
  try {
    const key = await webcrypto.subtle.importKey(
      "jwk",
      publicKey,
      { name: "Ed25519", namedCurve: "Ed25519" },
      false,
      ["verify"],
    );
    const signature = Buffer.from(signatureBase64Url, "base64url");
    const data = new TextEncoder().encode(message);
    return await webcrypto.subtle.verify({ name: "Ed25519" }, key, signature, data);
  } catch {
    return false;
  }
}

async function serveStatic(pathname: string, response: ServerResponse): Promise<void> {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../web");
  const requested = pathname === "/" ? "index.html" : pathname.replace(/^\//, "");
  const file = path.resolve(root, requested);

  if (!file.startsWith(root)) {
    sendJson(response, 403, { error: "Forbidden" });
    return;
  }

  try {
    const data = await readFile(file);
    const extension = path.extname(file);
    const contentType =
      extension === ".html"
        ? "text/html"
        : extension === ".css"
          ? "text/css"
          : extension === ".js"
            ? "text/javascript"
            : "application/octet-stream";
    applySecurityHeaders(response);
    response.setHeader("content-type", contentType);
    response.writeHead(200);
    response.end(data);
  } catch {
    sendJson(response, 404, { error: "Not found" });
  }
}

function getSessionIdentity(request: IncomingMessage) {
  const cookie = request.headers.cookie ?? "";
  const match = cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith("digiskye_session="));
  if (!match) return undefined;
  return store.getSession(match.slice("digiskye_session=".length));
}

export const server = createServer(async (request, response) => {
  const url = new URL(request.url ?? "/", `http://${request.headers.host ?? "localhost"}`);

  try {
    const remoteAddress = request.socket.remoteAddress ?? "unknown";
    const now = Date.now();
    const window = rateWindows.get(remoteAddress);
    if (!window || window.resetAt <= now) {
      rateWindows.set(remoteAddress, { count: 1, resetAt: now + 15 * 60_000 });
    } else {
      window.count += 1;
      if (window.count > 100) {
        applySecurityHeaders(response);
        response.setHeader("retry-after", String(Math.ceil((window.resetAt - now) / 1000)));
        sendJson(response, 429, { error: "Too many requests" });
        return;
      }
    }

    if (request.method === "POST" && url.pathname === "/api/register") {
      const body = (await readJson(request)) as Record<string, unknown>;
      const displayName =
        typeof body.displayName === "string" ? body.displayName.trim().slice(0, 80) : "";
      const registrationSignature =
        typeof body.signature === "string" ? body.signature : "";
      if (!displayName || !isPublicKey(body.publicKey) || !registrationSignature) {
        sendJson(response, 400, { error: "Display name and Ed25519 public key are required" });
        return;
      }

      const publicKey = sanitizePublicKey(body.publicKey);
      if (store.findByPublicKey(publicKey.x)) {
        sendJson(response, 409, { error: "Public key is already registered" });
        return;
      }

      const registrationMessage = `${DIGISKYE_CONTEXT}|register|${publicKey.x}|${displayName}`;
      const ownershipVerified = await verifySignature(
        publicKey,
        registrationSignature,
        registrationMessage,
      );
      if (!ownershipVerified) {
        sendJson(response, 401, { error: "Public-key ownership proof rejected" });
        return;
      }

      const id = generateDigiprint();
      store.add({
        id,
        displayName,
        publicKey,
        createdAt: new Date().toISOString(),
      });
      store.addAuditEvent({ actorId: id, action: "identity.registered" });
      sendJson(response, 201, { id, displayName });
      return;
    }

    if (request.method === "POST" && url.pathname === "/api/challenge") {
      const body = (await readJson(request)) as Record<string, unknown>;
      const id = typeof body.id === "string" ? body.id : "";
      if (!store.get(id)) {
        sendJson(response, 404, { error: "Identity not found" });
        return;
      }

      const challenge = createChallenge();
      store.setChallenge(id, challenge);
      sendJson(response, 200, { challenge, expiresInSeconds: 60 });
      return;
    }

    if (request.method === "POST" && url.pathname === "/api/verify") {
      const body = (await readJson(request)) as Record<string, unknown>;
      const id = typeof body.id === "string" ? body.id : "";
      const challenge = typeof body.challenge === "string" ? body.challenge : "";
      const signature = typeof body.signature === "string" ? body.signature : "";
      const identity = store.get(id);

      if (!identity || !store.consumeChallenge(id, challenge)) {
        sendJson(response, 401, { error: "Invalid or expired challenge" });
        return;
      }

      const loginMessage = `${DIGISKYE_CONTEXT}|login|${id}|${challenge}`;
      const contextVerified = await verifySignature(identity.publicKey, signature, loginMessage);
      if (!contextVerified) {
        sendJson(response, 401, { error: "Signature context rejected" });
        return;
      }

      const session = store.createSession(id);
      store.addAuditEvent({ actorId: id, action: "session.verified" });
      applySecurityHeaders(response);
      response.setHeader(
        "set-cookie",
        `digiskye_session=${session}; HttpOnly; SameSite=Strict; Path=/; Max-Age=900`,
      );
      sendJson(response, 200, { verified: true, id, displayName: identity.displayName });
      return;
    }

    if (request.method === "POST" && url.pathname === "/api/invitations") {
      const identity = getSessionIdentity(request);
      if (!identity) {
        sendJson(response, 401, { error: "Session required" });
        return;
      }
      await readJson(request);
      const token = store.createInvitation(identity.id);
      store.addAuditEvent({ actorId: identity.id, action: "invitation.created", targetId: token });
      sendJson(response, 201, {
        token,
        link: `${url.protocol}//${url.host}/invite/${token}`,
      });
      return;
    }

    if (request.method === "GET" && url.pathname.endsWith("/qr")) {
      const parts = url.pathname.split("/");
      const token = decodeURIComponent(parts.at(-2) ?? "");
      const invitation = store.getInvitation(token);
      if (!invitation) {
        sendJson(response, 404, { error: "Invitation not found or expired" });
        return;
      }
      const svg = await QRCode.toString(
        `${url.protocol}//${url.host}/invite/${token}`,
        { type: "svg", margin: 1 },
      );
      applySecurityHeaders(response);
      response.setHeader("content-type", "image/svg+xml");
      response.writeHead(200);
      response.end(svg);
      return;
    }

    if (request.method === "GET" && url.pathname.startsWith("/api/invitations/")) {
      const token = decodeURIComponent(url.pathname.slice("/api/invitations/".length));
      const invitation = store.getInvitation(token);
      if (!invitation) {
        sendJson(response, 404, { error: "Invitation not found or expired" });
        return;
      }
      const owner = store.get(invitation.ownerId);
      sendJson(response, 200, {
        token,
        ownerId: invitation.ownerId,
        displayName: owner?.displayName,
      });
      return;
    }

    if (request.method === "POST" && url.pathname === "/api/connections") {
      const identity = getSessionIdentity(request);
      if (!identity) {
        sendJson(response, 401, { error: "Session required" });
        return;
      }
      const body = (await readJson(request)) as Record<string, unknown>;
      const peerId = typeof body.peerId === "string" ? body.peerId : "";
      const invitationToken = typeof body.invitationToken === "string" ? body.invitationToken : "";
      const invitation = invitationToken ? store.getInvitation(invitationToken) : undefined;
      const resolvedPeerId = invitation?.ownerId ?? peerId;
      if (!resolvedPeerId || !store.get(resolvedPeerId) || resolvedPeerId === identity.id) {
        sendJson(response, 400, { error: "A valid different Digiprint is required" });
        return;
      }
      const connectionId = store.createConnection(identity.id, resolvedPeerId);
      store.addAuditEvent({
        actorId: identity.id,
        action: "connection.requested",
        targetId: resolvedPeerId,
        details: { connectionId },
      });
      sendJson(response, 201, { id: connectionId, status: "pending" });
      return;
    }

    if (request.method === "PATCH" && url.pathname.startsWith("/api/connections/")) {
      const identity = getSessionIdentity(request);
      if (!identity) {
        sendJson(response, 401, { error: "Session required" });
        return;
      }
      const parts = url.pathname.split("/");
      const connectionId = decodeURIComponent(parts.at(-1) ?? "");
      const connection = store.getConnection(connectionId);
      if (!connection || (connection.ownerId !== identity.id && connection.peerId !== identity.id)) {
        sendJson(response, 403, { error: "Not authorized for this connection" });
        return;
      }
      const body = (await readJson(request)) as Record<string, unknown>;
      const status = body.status;
      if (!["approved", "rejected", "paused", "blocked", "revoked"].includes(String(status))) {
        sendJson(response, 400, { error: "Invalid connection status" });
        return;
      }
      store.setConnectionStatus(
        connectionId,
        String(status) as "approved" | "rejected" | "paused" | "blocked" | "revoked",
      );
      store.addAuditEvent({
        actorId: identity.id,
        action: "connection.status_changed",
        targetId: connectionId,
        details: { status: String(status) },
      });
      sendJson(response, 200, { id: connectionId, status });
      return;
    }

    if (request.method === "PUT" && url.pathname.includes("/permissions")) {
      const identity = getSessionIdentity(request);
      if (!identity) {
        sendJson(response, 401, { error: "Session required" });
        return;
      }
      const connectionId = decodeURIComponent(url.pathname.split("/")[3] ?? "");
      const connection = store.getConnection(connectionId);
      if (!connection || (connection.ownerId !== identity.id && connection.peerId !== identity.id)) {
        sendJson(response, 403, { error: "Not authorized for this connection" });
        return;
      }
      const body = (await readJson(request)) as Record<string, unknown>;
      const allowed = body.allowed === true;
      const capability = body.capability;
      if (!["messages", "voice", "video", "files"].includes(String(capability))) {
        sendJson(response, 400, { error: "Invalid permission capability" });
        return;
      }
      store.setPermission(
        connectionId,
        String(capability) as "messages" | "voice" | "video" | "files",
        allowed,
      );
      store.addAuditEvent({
        actorId: identity.id,
        action: "permission.changed",
        targetId: connectionId,
        details: { capability: String(capability), allowed },
      });
      sendJson(response, 200, { connectionId, capability, allowed });
      return;
    }

    if (request.method === "POST" && url.pathname === "/api/vault") {
      const identity = getSessionIdentity(request);
      if (!identity) {
        sendJson(response, 401, { error: "Session required" });
        return;
      }
      const body = (await readJson(request)) as Record<string, unknown>;
      const itemType = body.itemType;
      const ciphertext = typeof body.ciphertext === "string" ? body.ciphertext : "";
      const iv = typeof body.iv === "string" ? body.iv : "";
      const kdfSalt = typeof body.kdfSalt === "string" ? body.kdfSalt : "";
      const kdfIterations =
        typeof body.kdfIterations === "number" && Number.isInteger(body.kdfIterations)
          ? body.kdfIterations
          : 0;
      if (
        !["contact", "note"].includes(String(itemType)) ||
        !ciphertext ||
        !iv ||
        !kdfSalt ||
        kdfIterations < 100_000
      ) {
        sendJson(response, 400, { error: "Valid encrypted vault item data is required" });
        return;
      }
      const id = store.addVaultItem({
        ownerId: identity.id,
        itemType: String(itemType) as "contact" | "note",
        ciphertext,
        iv,
        kdfSalt,
        kdfIterations,
      });
      store.addAuditEvent({
        actorId: identity.id,
        action: "vault_item.created",
        targetId: id,
        details: { itemType: String(itemType) },
      });
      sendJson(response, 201, { id });
      return;
    }

    if (request.method === "GET" && url.pathname === "/api/audit") {
      const identity = getSessionIdentity(request);
      if (!identity) {
        sendJson(response, 401, { error: "Session required" });
        return;
      }
      sendJson(response, 200, { items: store.getAuditEvents(identity.id) });
      return;
    }

    if (request.method === "GET" && url.pathname === "/api/vault") {
      const identity = getSessionIdentity(request);
      if (!identity) {
        sendJson(response, 401, { error: "Session required" });
        return;
      }
      sendJson(response, 200, { items: store.getVaultItems(identity.id) });
      return;
    }

    if (request.method === "GET" && url.pathname.startsWith("/api/identity/")) {
      const id = decodeURIComponent(url.pathname.slice("/api/identity/".length));
      const identity = store.get(id);
      if (!identity) {
        sendJson(response, 404, { error: "Identity not found" });
        return;
      }

      sendJson(response, 200, {
        id: identity.id,
        displayName: identity.displayName,
        createdAt: identity.createdAt,
      });
      return;
    }

    if (request.method === "GET") {
      serveStatic(url.pathname, response);
      return;
    }

    sendJson(response, 404, { error: "Not found" });
  } catch (error) {
    if (error instanceof RequestTooLargeError) {
      sendJson(response, 413, { error: "Request body too large" });
    } else if (error instanceof SyntaxError) {
      sendJson(response, 400, { error: "Invalid JSON" });
    } else {
      sendJson(response, 500, { error: "Internal server error" });
    }
  }
});

if (process.env.NODE_ENV !== "test") {
  server.listen(port, "127.0.0.1", () => {
    console.log(`DigiSkye is running at http://localhost:${port}`);
  });
}
