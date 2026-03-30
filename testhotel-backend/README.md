# TestHotel Backend

Type-safe Express BFF for Emerging Travel (RateHawk) Phase 1 flows (`search` and `hotel content`), using Prisma 7 + PostgreSQL.

## Stack

- Node.js + Express + TypeScript (strict)
- Zod validation
- Prisma 7 (`prisma-client` generator + `@prisma/adapter-pg`)
- PostgreSQL (Docker Compose)

## Endpoints

- `GET /api/health`
- `POST /api/search`
- `GET /api/hotels/:hotelId`
- `GET /api/lookups/destinations` (placeholder for suggest flow)

## Environment

Copy `.env.example` to `.env` and set:

- `DATABASE_URL`
- `RATEHAWK_BASE_URL`
- `RATEHAWK_KEY_ID`
- `RATEHAWK_API_KEY`
- optional timeout/cache settings

Authentication to ET API is sent as basic auth (`key_id:api_key`), as documented in ET cURL examples.

## Local setup

```bash
# 1) start postgres + adminer
docker compose up -d

# 2) install deps
npm install

# 3) generate prisma client (prisma 7)
npm run prisma:generate

# 4) run migrations
npm run prisma:migrate

# 5) run dev server
npm run dev
```

## Notes on ET docs alignment

- Search flow calls `/search/serp/region/` with transformed payload.
- Hotel content flow calls `/hotel/info/` by hotel id.
- DTO mapping keeps supplier-specific fields isolated from frontend contract.
- Errors are normalized before returning to frontend.
