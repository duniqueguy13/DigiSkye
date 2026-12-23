# DigiSkye Deployment Guide

DigiSkye is currently intended for local or first-party-hosted use. It uses
Node.js, SQLite, Web Crypto, and same-origin browser APIs.

## Local development

Requirements:

- Node.js 24 or newer
- npm

Start the application:

```powershell
npm install
npm run dev
```

Open `http://localhost:3000`.

Before changes are considered complete, run:

```powershell
npm test
npm run typecheck
npm run build
```

## Data storage

The default SQLite database is `digiskye.db`. Set `DIGISKYE_DB` to another
path or to `:memory:` for isolated test processes.

Back up the SQLite database and its `-wal` and `-shm` sidecars consistently
as a set. Do not copy private keys or vault passphrases into source control.

## Host prerequisites

- Terminate HTTPS before exposing the service.
- Bind only to intended interfaces and place access controls in front of
  administrative or internal endpoints.
- Configure persistent disk storage for SQLite.
- Set `PORT` only if the hosting platform requires a non-default port.
- Run the application with a non-administrator operating-system account.
- Restrict database-file permissions to the application process.

## Security operations

- Server-side authorization remains mandatory; browser controls are not
  security boundaries.
- Keep private keys and vault passphrases on the user's device.
- Never commit `.env` files, tokens, private keys, or database snapshots
  containing real identities.
- Review audit events for account and authorization changes.
- Rotate or revoke sessions and invitations as operationally required.

## Deployment approval

Cloud resources and paid services must not be created or deployed without
explicit founder approval. The DigiSkye proprietary license also applies to
all deployment artifacts.
