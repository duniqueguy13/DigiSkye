# DigiSkye API

The API is an HTTP JSON service served on the same origin as the web
application. JSON request bodies are limited to 16 KB.

## Authentication

Most protected operations require a signed Ed25519 challenge and a
`digiskye_session` HTTP-only, SameSite=Strict cookie. Sessions expire after
15 minutes.

All JSON responses include `no-store`, `x-content-type-options: nosniff`,
`x-frame-options: DENY`, `referrer-policy: no-referrer`, and a restrictive
Content-Security-Policy header.

## Identities

### `POST /api/register`

Creates an identity. The server accepts only an Ed25519 public JWK containing
`kty`, `crv`, and `x`; private JWK fields are discarded.

The signature must be a base64url Ed25519 signature of:

```text
digiskye:v1|register|<publicKey.x>|<displayName>
```

Request:

```json
{
  "displayName": "Ada",
  "publicKey": { "kty": "OKP", "crv": "Ed25519", "x": "..." },
  "signature": "..."
}
```

Response: `201`

```json
{ "id": "DGP-XXXX-XXXX-XXXX", "displayName": "Ada" }
```

Returns `400` for invalid input, `409` for a duplicate public key, or `401`
for a failed ownership proof.

### `POST /api/challenge`

Creates a one-time challenge that expires after 60 seconds.

```json
{ "id": "DGP-XXXX-XXXX-XXXX" }
```

Response: `200`

```json
{ "challenge": "...", "expiresInSeconds": 60 }
```

Returns `404` when the identity does not exist.

### `POST /api/verify`

Consumes a challenge and creates a session.

The signature must be a base64url Ed25519 signature of:

```text
digiskye:v1|login|<id>|<challenge>
```

```json
{
  "id": "DGP-XXXX-XXXX-XXXX",
  "challenge": "...",
  "signature": "..."
}
```

Response: `200`

```json
{ "verified": true, "id": "DGP-XXXX-XXXX-XXXX", "displayName": "Ada" }
```

The response sets `digiskye_session` in a HTTP-only, SameSite=Strict cookie.
Returns `401` for an unknown identity, invalid signature, expired challenge,
or replayed challenge.

### `GET /api/identity/:id`

Returns public identity data.

Response: `200`

```json
{
  "id": "DGP-XXXX-XXXX-XXXX",
  "displayName": "Ada",
  "createdAt": "2026-01-01T00:00:00.000Z"
}
```

Returns `404` when the identity does not exist.

## Invitations

### `POST /api/invitations`

Requires a session. Creates a 15-minute invitation for the authenticated
identity.

Response: `201`

```json
{
  "token": "...",
  "link": "http://localhost:3000/invite/..."
}
```

### `GET /api/invitations/:token`

Returns public invitation details.

```json
{
  "token": "...",
  "ownerId": "DGP-XXXX-XXXX-XXXX",
  "displayName": "Ada"
}
```

Returns `404` for an unknown or expired invitation.

### `GET /api/invitations/:token/qr`

Returns an SVG QR code containing the invitation link.

## Connections

### `POST /api/connections`

Requires a session. Create a pending connection to a peer ID or an invitation
token. The peer must exist and must differ from the authenticated identity.

```json
{ "peerId": "DGP-XXXX-XXXX-XXXX" }
```

or:

```json
{ "invitationToken": "..." }
```

Response: `201`

```json
{ "id": "connection-uuid", "status": "pending" }
```

Returns `400` for invalid peer data or `401` without a session.

### `PATCH /api/connections/:connectionId`

Requires a session and membership in the connection.

```json
{ "status": "approved" }
```

Valid statuses are `approved`, `rejected`, `paused`, `blocked`, and `revoked`.
Response: `200`

```json
{ "id": "connection-uuid", "status": "approved" }
```

Returns `403` for a session that is not a connection participant.

### `PUT /api/connections/:connectionId/permissions`

Requires a session and membership in the connection.

```json
{ "capability": "messages", "allowed": true }
```

Valid capabilities are `messages`, `voice`, `video`, and `files`. Each
capability defaults to deny.

Response: `200`

```json
{
  "connectionId": "connection-uuid",
  "capability": "messages",
  "allowed": true
}
```

An allowed capability is effective only while the connection status is
`approved`.

## Vault

The browser derives a 256-bit AES key using PBKDF2-SHA256 and encrypts vault
plaintext with AES-256-GCM. `ciphertext`, `iv`, and `kdfSalt` are base64url
strings.

### `POST /api/vault`

Requires a session.

```json
{
  "itemType": "note",
  "ciphertext": "...",
  "iv": "...",
  "kdfSalt": "...",
  "kdfIterations": 210000
}
```

`itemType` must be `contact` or `note`; `kdfIterations` must be an integer of
at least 100,000.

Response: `201`

```json
{ "id": "vault-item-uuid" }
```

### `GET /api/vault`

Requires a session and returns only the authenticated identity's encrypted
items.

```json
{
  "items": [
    {
      "id": "vault-item-uuid",
      "itemType": "note",
      "ciphertext": "...",
      "iv": "...",
      "kdfSalt": "...",
      "kdfIterations": 210000,
      "createdAt": "2026-01-01T00:00:00.000Z"
    }
  ]
}
```

## Audit

### `GET /api/audit`

Requires a session. Returns at most 100 most recent events where the
authenticated identity is the actor or target.

```json
{
  "items": [
    {
      "id": "audit-event-uuid",
      "actorId": "DGP-XXXX-XXXX-XXXX",
      "action": "vault_item.created",
      "targetId": "vault-item-uuid",
      "details": { "itemType": "note" },
      "createdAt": "2026-01-01T00:00:00.000Z"
    }
  ]
}
```

## Common errors

Errors use JSON:

```json
{ "error": "Human-readable description" }
```

| Status | Meaning |
|---|---|
| `400` | Malformed JSON or invalid request fields |
| `401` | Missing session or failed proof verification |
| `403` | Authenticated session is not authorized |
| `404` | Resource or route not found |
| `409` | Conflict, such as a duplicate public key |
| `413` | Request body exceeds 16 KB |
| `429` | Per-address rate limit exceeded |
| `500` | Unexpected server error |

The API limits each remote address to 100 requests per 15-minute window.
