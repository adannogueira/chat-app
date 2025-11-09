import { CamelCasePlugin, Kysely, PostgresDialect, sql } from "kysely";
import { DB } from "kysely-codegen";
import { Pool } from "pg";
import { config } from "dotenv";

config();

export default async function clearDatabase() {
  const tables = ['authentication.users', 'public.conversations', 'public.messages'] as const;
  const dialect = new PostgresDialect({
    pool: new Pool({ connectionString: process.env.DATABASE_URL }),
  });
  const db = new Kysely<DB>({ dialect, plugins: [new CamelCasePlugin()] });
  await db.executeQuery(
    sql`TRUNCATE TABLE ${sql.raw(tables.join(', '))} RESTART IDENTITY CASCADE`.compile(db)
  );
  await db.destroy();
}