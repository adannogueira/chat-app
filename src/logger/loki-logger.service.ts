import { Injectable, LoggerService as NestLoggerService } from '@nestjs/common';
import * as winston from 'winston';
import LokiTransport from 'winston-loki';
import { EnvService } from '@/configuration/env.service';

@Injectable()
export class LokiLoggerService implements NestLoggerService {
  private logger: winston.Logger;

  constructor(private envService: EnvService) {
    const lokiHost = this.envService.get('LOKI_HOST') || 'loki';
    const lokiPort = this.envService.get('LOKI_PORT') || 3100;

    this.logger = winston.createLogger({
      level: 'warn',
      format: winston.format.json(),
      transports: [
        new winston.transports.Console({
          format: winston.format.combine(
            winston.format.colorize(),
            winston.format.timestamp(),
            winston.format.printf(({ timestamp, level, message, context, ...meta }) => {
              const ctx = context ? `[${context}] ` : '';
              const metaStr = Object.keys(meta).length ? JSON.stringify(meta) : '';
              return `${timestamp} ${level}: ${ctx}${message} ${metaStr}`;
            }),
          ),
        }),
        new LokiTransport({
          host: `http://${lokiHost}:${lokiPort}`,
          labels: { app: 'chat-app' },
          json: true,
          format: winston.format.json(),
          replaceTimestamp: true,
          onConnectionError: (err) => {
            console.error('Loki connection error:', err);
          },
        }),
      ],
    });
  }

  log(message: string, context?: string) {
    this.logger.log(message, { context });
  }

  error(message: string, trace?: string, context?: string) {
    this.logger.error(message, { context, trace });
  }

  warn(message: string, context?: string) {
    this.logger.warn(message, { context });
  }
  
  debug(message: string, context?: string) {
    this.logger.debug(message, { context });
  }
  
  verbose(message: string, context?: string) {
    this.logger.verbose(message, { context });
  }
}
