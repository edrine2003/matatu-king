/**
 * Data migration script: SQLite → PostgreSQL
 * Usage: node scripts/migrate-to-postgres.cjs <POSTGRES_URL>
 *
 * This script reads all data from the local SQLite DB and
 * inserts it into a PostgreSQL database.
 * Run once after switching the production database.
 */
const { PrismaClient: SqliteClient } = require('@prisma/client');

async function main() {
  const pgUrl = process.argv[2];
  if (!pgUrl) {
    console.error('Usage: node migrate-to-postgres.cjs <POSTGRES_URL>');
    process.exit(1);
  }

  const sqlite = new SqliteClient(); // uses local .env DATABASE_URL (SQLite)

  // Dynamically create a Postgres client
  const { PrismaClient: PgClient } = require('@prisma/client');
  const pg = new PgClient({ datasources: { db: { url: pgUrl } } });

  console.log('Reading SQLite data...');
  const [users, wallets, stats] = await Promise.all([
    sqlite.user.findMany(),
    sqlite.wallet.findMany({ include: { transactions: true } }),
    sqlite.playerStats.findMany(),
  ]);

  console.log(`Found ${users.length} users, ${wallets.length} wallets, ${stats.length} stats`);
  console.log('Writing to PostgreSQL...');

  for (const u of users) {
    await pg.user.upsert({ where: { id: u.id }, update: u, create: u });
  }
  for (const w of wallets) {
    const { transactions, ...wallet } = w;
    await pg.wallet.upsert({ where: { id: wallet.id }, update: wallet, create: wallet });
    for (const t of transactions) {
      await pg.walletTransaction.upsert({ where: { id: t.id }, update: t, create: t });
    }
  }
  for (const s of stats) {
    await pg.playerStats.upsert({ where: { id: s.id }, update: s, create: s });
  }

  console.log('Migration complete!');
  await sqlite.$disconnect();
  await pg.$disconnect();
}

main().catch(err => { console.error(err); process.exit(1); });
