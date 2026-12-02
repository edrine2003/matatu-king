# Switching to PostgreSQL (Production)

## Why switch
SQLite works fine for development and small traffic.
For production on Render (or any cloud), PostgreSQL is recommended because:
- Data persists across deployments without a paid disk
- Supports concurrent connections properly
- Render offers a free PostgreSQL instance (90-day trial, then $7/month)

## Steps

### 1. Create a PostgreSQL database on Render
1. Go to https://dashboard.render.com
2. Click **New +** → **PostgreSQL**
3. Name it `playzone-db`, choose the **Free** plan
4. Click **Create Database**
5. Copy the **Internal Database URL** (starts with `postgresql://`)

### 2. Update the schema provider
In `server/prisma/schema.prisma`, change:
```prisma
datasource db {
  provider = "sqlite"    ← change to "postgresql"
  url      = env("DATABASE_URL")
}
```

### 3. Set environment variables on Render (backend service)
Add/update:
```
DATABASE_URL=<your Internal Database URL from step 1>
```

### 4. Deploy
Push to GitHub. The build command `npx prisma generate && npx prisma db push` will
create all tables in PostgreSQL automatically.

### 5. Local development
Keep `server/.env` pointing to SQLite:
```
DATABASE_URL="file:./dev.db"
```
Your local dev still uses SQLite. Only production uses PostgreSQL.

## Data migration
If you have existing data in SQLite that you want to move to PostgreSQL,
run the migration script:
```bash
node scripts/migrate-to-postgres.cjs <POSTGRES_URL>
```
