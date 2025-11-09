import { type Kysely, sql } from 'kysely';

export async function up(database: Kysely<unknown>): Promise<void> {
  await database.schema
    .createTable('public.conversations')
    .addColumn('id', 'uuid', (column) => column.primaryKey().notNull())
    .addColumn('name', 'text', (column) => column.notNull())
    .addColumn('type', 'text', (column) => column.notNull().check(sql`type IN ('direct', 'group')`))
    .addColumn('participants', 'jsonb', (column) => column.notNull().defaultTo('[]'))
    .addColumn('last_message', 'timestamptz')
    .addColumn('owner', 'uuid', (column) => 
      column.notNull().references('authentication.users.id').onDelete('cascade')
    )
    .addColumn('created_at', 'timestamptz', (column) => column.defaultTo(sql`CURRENT_TIMESTAMP`).notNull())
    .addColumn('updated_at', 'timestamptz', (column) => column.defaultTo(sql`CURRENT_TIMESTAMP`).notNull())
    .execute();

  await database.schema
    .createIndex('conversations_participants_index')
    .on('public.conversations')
    .using('gin')
    .column('participants')
    .execute();

  await database.schema
    .createIndex('conversations_owner_index')
    .on('public.conversations')
    .column('owner')
    .execute();
}

export async function down(database: Kysely<unknown>) {
  await database.schema.dropTable('public.conversations').execute();
}
