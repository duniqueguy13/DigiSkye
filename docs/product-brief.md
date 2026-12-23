# DigiSkye Product Brief

## Purpose
DigiSkye gives people a permission-based digital communications identity.
Each user owns one unique Digiprint.

## Core promise
A Digiprint lets a person decide who can reach them and how. It is not a
password or a bearer secret.

## MVP scope
The first release will provide:

- account and Digiprint creation;
- browser-generated Ed25519 public/private key pairs;
- signed proof of key ownership;
- signed server challenges and sessions;
- invitations and connection approval;
- messages, voice, video, and file permissions;
- pause, block, and revoke controls;
- an encrypted personal vault.

## Out of initial scope
The MVP does not replace the public telephone network, emergency calling,
cellular service, or satellite internet.

## Product principles
- Server authorization is mandatory.
- Permission defaults are deny.
- Revocation is checked when an action occurs.
- Private keys and vault content remain on the user's device.
- The server stores public keys and encrypted content, never private keys or
  plaintext vault content.
