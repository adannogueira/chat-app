import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { ConfigurationModule } from '@/configuration/configuration.module';
import { UserRepository } from './infra/user.repository';
import { AuthenticationService } from './application/authentication.service';
import { LocalStrategy } from './application/strategies/local.strategy';
import { AuthenticationController } from './presentation/controllers/authentication.controller';
import { SessionSerializer } from './infra/passport.serializer';
import session from 'express-session';
import passport from 'passport';
import { EnvService } from '@/configuration/env.service';

@Module({
  imports: [
    PassportModule.register({ session: true }),
    ConfigurationModule,
  ],
  providers: [UserRepository, AuthenticationService, LocalStrategy, SessionSerializer],
  controllers: [AuthenticationController]
})
export class AuthenticationModule implements NestModule {
  constructor(private readonly envService: EnvService) {}

  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(
        session({
          secret: this.envService.get('COOKIE_SECRET'),
          saveUninitialized: false,
          resave: false,
          cookie: {
            maxAge: this.envService.get('SESSION_AGE'),
          },
        }),
        passport.initialize(),
        passport.session(),
      )
      .forRoutes('*path');
  }
}