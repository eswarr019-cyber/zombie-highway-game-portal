# Game Portal

Basic login + dashboard for the 3D game platform.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000

## Deploy to Railway (static)

1. Push to GitHub
2. On Railway create a **Website** and connect the repo
3. It will detect the static export and serve free from CDN

## Next steps

- Replace demo login with real auth (Clerk, Supabase, or custom JWT + Railway Postgres)
- Embed Unity WebGL builds for each game
- Add progress sync and entitlements
