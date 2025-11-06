import { type Kysely, sql } from 'kysely';

export async function up(database: Kysely<unknown>): Promise<void> {
  await database.schema.createSchema('authentication').execute();
  await database.schema
    .createTable('authentication.users')
    .addColumn('id', 'uuid', (column) => column.primaryKey().notNull())
    .addColumn('username', 'text', (column) => column.notNull().unique())
    .addColumn('password', 'text', (column) => column.notNull())
    .addColumn('createdAt', 'timestamptz', (column) => column.defaultTo(sql`CURRENT_TIMESTAMP`).notNull())
    .addColumn('updatedAt', 'timestamptz', (column) => column.defaultTo(sql`CURRENT_TIMESTAMP`).notNull())
    .addColumn('lastSeenAt', 'timestamptz', (column) => column.defaultTo(sql`CURRENT_TIMESTAMP`).notNull())
    .execute();

  await database.schema.createIndex('usersUsernameIndex').on('authentication.users').column('username').execute();
}

export async function down(database: Kysely<unknown>) {
  await database.schema.dropTable('authentication.users').execute();
}