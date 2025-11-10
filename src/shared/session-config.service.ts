import { Injectable } from '@nestjs/common';
import { EnvService } from '@/configuration/env.service';
import { RedisStore } from 'connect-redis';
import { createClient, RedisClientType } from 'redis';
import session from 'express-session';

@Injectable()
export class SessionConfigService {
  private static redisClient: RedisClientType | null = null;
  private static redisStore: RedisStore | null = null;
  private static sessionMiddleware: any = null;
  private static initPromise: Promise<void> | null = null;

  constructor(private readonly envService: EnvService) {}

  async ensureInitialized() {
    if (SessionConfigService.initPromise) return SessionConfigService.initPromise;
    SessionConfigService.initPromise = this.initialize();
    return SessionConfigService.initPromise;
  }

  private async initialize() {
    if (SessionConfigService.sessionMiddleware) return;
    try {
      SessionConfigService.redisClient = createClient({
        socket: {
          host: this.envService.get('REDIS_HOST'),
          port: this.envService.get('REDIS_PORT'),
        },
      });
      SessionConfigService.redisClient.on('error', (err) => 
        console.error('Redis Client Error', err)
      );
      await SessionConfigService.redisClient.connect();
      SessionConfigService.redisStore = new RedisStore({
        client: SessionConfigService.redisClient,
        prefix: 'chat-app:sess:',
      });
      SessionConfigService.sessionMiddleware = session({
        store: SessionConfigService.redisStore,
        secret: this.envService.get('COOKIE_SECRET'),
        saveUninitialized: false,
        resave: false,
        cookie: {
          maxAge: this.envService.get('SESSION_AGE'),
        },
      });
    } catch (error) {
      SessionConfigService.sessionMiddleware = session({
        secret: this.envService.get('COOKIE_SECRET'),
        saveUninitialized: false,
        resave: false,
        cookie: {
          maxAge: this.envService.get('SESSION_AGE'),
        },
      });
    }
  }

  getSessionMiddleware() {
    if (!SessionConfigService.sessionMiddleware) {
      throw new Error('Session middleware not initialized. Call ensureInitialized() first.');
    }
    return SessionConfigService.sessionMiddleware;
  }

  getRedisStore() {
    return SessionConfigService.redisStore;
  }
}
