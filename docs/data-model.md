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

Future planned tables:

- `connections`: owner, peer, and approval state;
- `permissions`: connection, capability, and allow/deny state;
- `vault_items`: encrypted item, device-derived key metadata, and item type;
- `audit_events`: account and authorization actions.
