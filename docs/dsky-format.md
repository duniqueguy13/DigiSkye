# DigiSkye `.dsky` File Format

The `.dsky` format is an encrypted, versioned proprietary container. It uses
no plaintext private keys or vault data.

## Encoding

All integers are unsigned, big-endian.

| Offset | Size | Field |
|---|---:|---|
| 0 | 4 | ASCII magic `DSKY` |
| 4 | 1 | Format version |
| 5 | 1 | Payload type |
| 6 | 1 | KDF identifier (`1` = PBKDF2-SHA256) |
| 7 | 2 | Salt length |
| 9 | 4 | PBKDF2 iteration count |
| 13 | 1 | AES-GCM IV length |
| 14 | salt length | KDF salt |
| then | IV length | AES-GCM IV |
| then | 4 | Ciphertext length |
| then | ciphertext length | AES-GCM ciphertext and authentication tag |

## Payload types

- `1`: Digiprint key backup
- `2`: vault export
- `3`: contact card

## Encryption

PBKDF2-SHA256 derives a 256-bit AES key from the user passphrase and a random
16-byte salt. AES-256-GCM encrypts the payload and provides tamper detection.

The authentication tag is part of the AES-GCM ciphertext. Wrong passphrases and
tampered files fail decryption.
