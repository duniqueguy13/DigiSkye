# DigiSkye Threat Model

## Protected assets

- Ed25519 private keys;
- challenge and session tokens;
- identity ownership;
- communication permissions;
- encrypted vault content;
- audit evidence and account recovery data.

## Trust boundaries

1. Browser and device: private-key operations and vault encryption happen here.
2. Network: requests may contain malicious or replayed data.
3. API server: authorization decisions and public identity records live here.
4. Future storage: encrypted user data should never expose plaintext.

## Threats and controls

| Threat | Control |
|---|---|
| Key theft or accidental export | Private keys stay in the browser except for explicit user backup |
| Key impersonation | Registration requires a signed ownership proof |
| Duplicate public keys | The server rejects duplicate public JWK keys |
| Challenge cancellation/replay | Challenges are independent and consumed once |
| Oversized requests | The server limits bodies and stops reading at 16 KB |
| Brute force and abuse | Per-address rate limits |
| Session theft | HTTP-only, SameSite cookies with short expiry |
| Cross-site/script attacks | CSP and security headers |
| Private JWK leakage | Store only public JWK fields |
| Invalid authorization | Default deny and server-side permission checks |

## Review assumptions

- HTTPS is required in deployment.
- Browser storage and device security are outside the server trust boundary.
- The server must fail closed if permission state is missing or invalid.
