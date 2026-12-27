# Zombie Highway Game Portal

Worldwide single-player 3D game platform starter.

## Contents

- **`game-portal/`** — Next.js login + dashboard (static export, ready for free Railway CDN hosting)
- **`zombie-highway-unity/`** — Unity 6 URP C# scripts for Zombie Highway Survival prototype

## Quick start

### Portal
```bash
cd game-portal
npm install
npm run dev
```

### Game
Open Unity 6, create a 3D URP project, and copy the scripts from `zombie-highway-unity/Scripts` into `Assets/`.

## Deploy to Railway (important)

This is a monorepo. Railway's Railpack looks at the root by default and fails because the Next.js app is in a subdirectory.

**Fix:**
1. In Railway, open your service → **Settings** tab.
2. Set **Root Directory** to `game-portal` (no leading slash).
3. Redeploy.

Railway will then only build the Next.js project and serve the static export for free from the CDN.

Repo: https://github.com/eswarr019-cyber/zombie-highway-game-portal
