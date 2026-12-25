# DigiSkye public website

Official company footprint for DigiSkye. This app is self-contained so Vercel can deploy it with **Root Directory** set to `apps/site`.

## Local development

```bash
cd apps/site
npm install
npm run dev
```

Open [http://localhost:3001](http://localhost:3001).

## Checks

```bash
npm run typecheck
npm run lint
npm run build
```

## Vercel

1. Import the DigiSkye repository.
2. Set **Root Directory** to `apps/site`.
3. Framework preset: Next.js.
4. Optionally set `NEXT_PUBLIC_SITE_URL` to the production origin so sitemap, robots, and Open Graph URLs are absolute.

Do not deploy cloud resources without founder approval.

## Honesty notes

This site describes the working Digiprint MVP only. It does not claim carrier, satellite, cloud, or other signed partnerships, live cellular service, PSTN or emergency calling, or production end-to-end encrypted voice and video.
