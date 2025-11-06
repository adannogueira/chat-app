import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { JwtModule } from '@nestjs/jwt';
import { JwtStrategy } from './application/strategies/jwt.strategy';
import { EnvService } from '@/configuration/env.service';
import { ConfigurationModule } from '@/configuration/configuration.module';
import { UserRepository } from './infra/user.repository';
import { AuthenticationService } from './application/authentication.service';
import { LocalStrategy } from './application/strategies/local.strategy';
import { AuthenticationController } from './presentation/controllers/authentication.controller';

@Module({
  imports: [
    PassportModule,
    ConfigurationModule,
    JwtModule.registerAsync({
      imports: [ConfigurationModule],
      inject: [EnvService],
      useFactory: (envService: EnvService) => ({
        secret: envService.get('JWT_SECRET'),
        signOptions: {
          expiresIn: `${envService.get('JWT_EXPIRATION_TIME')}s`,
        },
      }),
    }),
  ],
  providers: [UserRepository, AuthenticationService, LocalStrategy, JwtStrategy],
  controllers: [AuthenticationController]
})
export class AuthenticationModule {}