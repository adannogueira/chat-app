import { CompiledQuery, type Kysely, sql } from 'kysely';

export async function up(database: Kysely<unknown>): Promise<void> {
  await database.schema.createSchema('authentication').execute();
  await database.schema
    .createTable('authentication.users')
    .addColumn('id', 'uuid', (column) => column.primaryKey().notNull())
    .addColumn('username', 'text', (column) => column.notNull().unique())
    .addColumn('password', 'text', (column) => column.notNull())
    .addColumn('created_at', 'timestamptz', (column) => column.defaultTo(sql`CURRENT_TIMESTAMP`).notNull())
    .addColumn('updated_at', 'timestamptz', (column) => column.defaultTo(sql`CURRENT_TIMESTAMP`).notNull())
    .addColumn('last_seen_at', 'timestamptz', (column) => column.defaultTo(sql`CURRENT_TIMESTAMP`).notNull())
    .execute();

  await sql`CREATE EXTENSION IF NOT EXISTS pg_trgm;`.execute(database);
  await database.schema.createIndex('users_username_index').on('authentication.users').using('gin').expression(sql`username gin_trgm_ops`).execute();
}

export async function down(database: Kysely<unknown>) {
  await database.schema.dropTable('authentication.users').execute();
}