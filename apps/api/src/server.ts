import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { webcrypto } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createChallenge, generateDigiskyeId } from "./identity.js";
import { IdentityStore, type PublicKeyJson } from "./store.js";

const port = Number(process.env.PORT ?? 3000);
const store = new IdentityStore();

function sendJson(response: ServerResponse, status: number, body: unknown): void {
  response.writeHead(status, {
    "content-type": "application/json",
    "cache-control": "no-store",
  });
  response.end(JSON.stringify(body));
}

async function readJson(request: IncomingMessage): Promise<unknown> {
  let body = "";
  for await (const chunk of request) {
    body += chunk;
  }

  if (body.length > 16_384) {
    throw new Error("Request body too large");
  }

  return body ? JSON.parse(body) : {};
}

function isPublicKey(value: unknown): value is PublicKeyJson {
  if (!value || typeof value !== "object") {
    return false;
  }

  const key = value as Record<string, unknown>;
  return key.kty === "OKP" && key.crv === "Ed25519" && typeof key.x === "string";
}

async function verifySignature(
  publicKey: PublicKeyJson,
  signatureBase64Url: string,
  challenge: string,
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
    const data = new TextEncoder().encode(challenge);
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
    response.writeHead(200, { "content-type": contentType });
    response.end(data);
  } catch {
    sendJson(response, 404, { error: "Not found" });
  }
}

export const server = createServer(async (request, response) => {
  const url = new URL(request.url ?? "/", `http://${request.headers.host ?? "localhost"}`);

  try {
    if (request.method === "POST" && url.pathname === "/api/register") {
      const body = (await readJson(request)) as Record<string, unknown>;
      const displayName =
        typeof body.displayName === "string" ? body.displayName.trim().slice(0, 80) : "";
      if (!displayName || !isPublicKey(body.publicKey)) {
        sendJson(response, 400, { error: "Display name and Ed25519 public key are required" });
        return;
      }

      const id = generateDigiskyeId();
      store.add({
        id,
        displayName,
        publicKey: body.publicKey,
        createdAt: new Date().toISOString(),
      });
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

      const verified = await verifySignature(identity.publicKey, signature, challenge);
      sendJson(response, verified ? 200 : 401, {
        verified,
        ...(verified ? { id, displayName: identity.displayName } : { error: "Signature rejected" }),
      });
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
    sendJson(response, error instanceof SyntaxError ? 400 : 500, {
      error: error instanceof SyntaxError ? "Invalid JSON" : "Internal server error",
    });
  }
});

if (process.env.NODE_ENV !== "test") {
  server.listen(port, "127.0.0.1", () => {
    console.log(`DigiSkye is running at http://localhost:${port}`);
  });
}
