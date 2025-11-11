import { Module } from '@nestjs/common';
import { ConfigurationModule } from '@/configuration/configuration.module';
import { LokiLoggerService } from './loki-logger.service';

@Module({
  imports: [ConfigurationModule],
  providers: [LokiLoggerService],
  exports: [LokiLoggerService],
})
export class LoggerModule {}
