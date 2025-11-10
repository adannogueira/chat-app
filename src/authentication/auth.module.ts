import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { ConfigurationModule } from '@/configuration/configuration.module';
import { UserRepository } from './infra/user.repository';
import { AuthenticationService } from './application/authentication.service';
import { LocalStrategy } from './application/strategies/local.strategy';
import { AuthenticationController } from './presentation/controllers/authentication.controller';
import { SessionSerializer } from './infra/passport.serializer';
import passport from 'passport';
import { SessionConfigService } from '@/shared/session-config.service';

@Module({
  imports: [
    PassportModule.register({ session: true }),
    ConfigurationModule,
  ],
  providers: [UserRepository, AuthenticationService, LocalStrategy, SessionSerializer, SessionConfigService],
  controllers: [AuthenticationController],
  exports: [SessionConfigService],
})
export class AuthenticationModule implements NestModule {
  constructor(private readonly sessionConfigService: SessionConfigService) {}

  async configure(consumer: MiddlewareConsumer) {
    await this.sessionConfigService.ensureInitialized();
    
    consumer
      .apply(
        this.sessionConfigService.getSessionMiddleware(),
        passport.initialize(),
        passport.session(),
      )
      .forRoutes('*path');
  }
}