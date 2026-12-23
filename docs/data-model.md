# DigiSkye Data Model

## Identity

| Field | Type | Rule |
|---|---|---|
| id | string | Unique Digiprint such as `DGP-XXXX-XXXX-XXXX` |
| displayName | string | 1-80 characters |
| publicKey | JSON object | Ed25519 public JWK containing only `kty`, `crv`, and `x` |
| createdAt | ISO timestamp | Set by the server |

## Challenge

| Field | Type | Rule |
|---|---|---|
| digiprintId | string | Reference to Identity |
| challenge | string | Random UUID |
| expiresAt | timestamp | 60 seconds by default |

Challenge records are one-time; consuming a challenge removes it.

## Session

| Field | Type | Rule |
|---|---|---|
| token | string | Random UUID |
| digiprintId | string | Identity successfully verified |
| expiresAt | timestamp | 15 minutes by default |

## Invitation

| Field | Type | Rule |
|---|---|---|
| token | string | Random UUID |
| ownerId | string | Reference to the inviting Identity |
| expiresAt | timestamp | 15 minutes by default |
| createdAt | ISO timestamp | Set by the server |

## Connection

| Field | Type | Rule |
|---|---|---|
| id | string | Random UUID |
| ownerId | string | Identity that created the connection |
| peerId | string | Different peer Identity |
| status | string | `pending`, `approved`, `rejected`, `paused`, `blocked`, or `revoked` |
| updatedAt | ISO timestamp | Set when status changes |

## Permission

| Field | Type | Rule |
|---|---|---|
| connectionId | string | Reference to Connection |
| capability | string | `messages`, `voice`, `video`, or `files` |
| allowed | boolean | Defaults to deny |

A capability is usable only when its permission is allowed and the connection
status is `approved`.

## Vault item

| Field | Type | Rule |
|---|---|---|
| id | string | Random UUID |
| ownerId | string | Identity that owns the encrypted item |
| itemType | string | `contact` or `note` |
| ciphertext | base64url string | AES-GCM ciphertext and authentication tag |
| iv | base64url string | AES-GCM initialization vector |
| kdfSalt | base64url string | 16-byte PBKDF2-SHA256 salt |
| kdfIterations | integer | At least 100,000 |
| createdAt | ISO timestamp | Set by the server |

Vault items are returned only to their owner. DigiSkye stores no plaintext
vault content or passphrase.

## Audit event

| Field | Type | Rule |
|---|---|---|
| id | string | Random UUID |
| actorId | string | Identity that performed or initiated the action |
| action | string | Stable account or authorization action name |
| targetId | string or null | Optional resource or peer identifier |
| details | JSON object | Non-secret action context |
| createdAt | ISO timestamp | Set by the server |

Audit results are limited to events involving the authenticated identity and
are capped at 100 most recent events.
