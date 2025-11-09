import { Module } from '@nestjs/common';
import { APP_FILTER, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { ZodSerializerInterceptor, ZodValidationPipe } from 'nestjs-zod';
import { AuthenticationModule } from '@/authentication/auth.module';
import { ConfigurationModule } from '@/configuration/configuration.module';
import { DatabaseModule } from '@/database/database.module';
import { ConversationModule } from '@/conversation/conversation.module';
import { MessageModule } from '@/message/message.module';
import { ZodExceptionFilter } from '@/shared/filters/zod-exception.filter';

@Module({
  imports: [
    DatabaseModule,
    ConfigurationModule,
    AuthenticationModule,
    ConversationModule,
    MessageModule,
  ],
  controllers: [],
  providers: [
    { provide: APP_PIPE, useClass: ZodValidationPipe },
    { provide: APP_INTERCEPTOR, useClass: ZodSerializerInterceptor },
    { provide: APP_FILTER, useClass: ZodExceptionFilter },
  ],
})
export class AppModule {}
