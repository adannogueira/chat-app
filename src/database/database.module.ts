import { Module } from '@nestjs/common';
import { CamelCasePlugin, PostgresDialect } from 'kysely';
import { KyselyModule } from 'nestjs-kysely';
import { Pool } from 'pg';
import { ConfigurationModule } from '@/configuration/configuration.module';
import { EnvService } from '@/configuration/env.service';

@Module({
  imports: [
    KyselyModule.forRootAsync({
      imports: [ConfigurationModule],
      inject: [EnvService],
      useFactory: (envService: EnvService) => ({
        dialect: new PostgresDialect({
          pool: new Pool({
            connectionString: envService.get('DATABASE_URL'),
          }),
        }),
        plugins: [new CamelCasePlugin()],
      }),
    }),
  ],
})
export class DatabaseModule {}