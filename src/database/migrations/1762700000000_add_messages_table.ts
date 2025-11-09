import { type Kysely, sql } from 'kysely';

export async function up(database: Kysely<unknown>): Promise<void> {
  await database.schema
    .createTable('public.messages')
    .addColumn('id', 'uuid', (column) => column.primaryKey().notNull())
    .addColumn('content', 'text', (column) => column.notNull())
    .addColumn('author_id', 'uuid', (column) => 
      column.notNull().references('authentication.users.id').onDelete('cascade')
    )
    .addColumn('conversation_id', 'uuid', (column) => 
      column.notNull().references('public.conversations.id').onDelete('cascade')
    )
    .addColumn('parent_id', 'uuid', (column) => 
      column.references('public.messages.id').onDelete('cascade')
    )
    .addColumn('is_edited', 'boolean', (column) => column.notNull().defaultTo(false))
    .addColumn('created_at', 'timestamptz', (column) => column.defaultTo(sql`CURRENT_TIMESTAMP`).notNull())
    .addColumn('updated_at', 'timestamptz', (column) => column.defaultTo(sql`CURRENT_TIMESTAMP`).notNull())
    .execute();

  await database.schema
    .createIndex('messages_conversation_id_index')
    .on('public.messages')
    .column('conversation_id')
    .execute();

  await database.schema
    .createIndex('messages_author_id_index')
    .on('public.messages')
    .column('author_id')
    .execute();

  await database.schema
    .createIndex('messages_parent_id_index')
    .on('public.messages')
    .column('parent_id')
    .execute();

  await database.schema
    .createIndex('messages_created_at_index')
    .on('public.messages')
    .column('created_at')
    .execute();
}

export async function down(database: Kysely<unknown>) {
  await database.schema.dropTable('public.messages').execute();
}
