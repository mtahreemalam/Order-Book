# Gloax OrderBook Web Preview

This is a web-only preview package of the Order Book app.

## What works

- Full UI interactions and animations
- Add/delete rows and columns
- Customer and Product add/edit/delete
- Sheet process/history simulation
- Lock/PIN flow (session demo)
- Invoice preview, print (`window.print`), CSV download

## Note

Data is session-only (browser `sessionStorage`) and intentionally not persisted to a real database.

## Local run

```bash
npm install
npm run dev
```

## Vercel deploy

```bash
npm install
npm i -g vercel
vercel login
vercel --prod
```
