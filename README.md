# DigiSkye

DigiSkye is a permission-based digital communications identity platform. Each user has a unique Digiprint.

## MVP milestone
- Generate a random Digiprint.
- Generate an Ed25519 public/private key pair in the browser.
- Register only the public key with the server.
- Challenge and verify signed requests server-side.
- Default to deny for future connection and permission features.

## Development principles
- Build the identity and permission-control MVP first.
- Enforce authorization on the server, not only in the UI.
- Use established cryptographic libraries and protocols.
- Never commit secrets, private keys, tokens, or `.env` files.
- Do not deploy cloud resources without founder approval.

## Run locally
```powershell
npm install
npm run dev
```

Open `http://localhost:3000`.

## Test
```powershell
npm test
npm run typecheck
npm run build
```

## Public company website
The marketing site lives in `apps/site`. It is a self-contained Next.js app
intended for Vercel with Root Directory `apps/site`. See `apps/site/README.md`.

## Documentation
- [API reference](docs/api.md)
- [Product brief](docs/product-brief.md)
- [Data model](docs/data-model.md)
- [Threat model](docs/threat-model.md)
- [`.dsky` file format](docs/dsky-format.md)
- [Deployment guide](docs/deployment.md)

## License
DigiSkye is proprietary software. See [LICENSE](LICENSE).
