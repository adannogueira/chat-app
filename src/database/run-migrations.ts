import { ConfigService } from '@nestjs/config';
import { config } from 'dotenv';
import { promises } from 'node:fs';
import { FileMigrationProvider, Kysely, Migrator, PostgresDialect } from 'kysely';
import * as path from 'node:path';
import { Pool } from 'pg';

config();

const configService = new ConfigService();

async function migrateToLatest() {
  const database = new Kysely({
    dialect: new PostgresDialect({
      pool: new Pool({ connectionString: configService.get('DATABASE_URL') }),
    }),
  });

  const migrator = new Migrator({
    db: database,
    provider: new FileMigrationProvider({
      fs: promises,
      path,
      migrationFolder: path.join(__dirname, 'migrations'),
    }),
  });

  const { error, results } = await migrator.migrateToLatest();

  for (const { status, migrationName } of results || []) {
    status === 'Success'
      ? console.info(`migration ${migrationName} finished`)
      : console.error(`migration ${migrationName} failed`);
  }

  if (error) {
    console.error('Failed to migrate');
    console.error(error);
    process.exit(1);
  }

  await database.destroy();
}

migrateToLatest();