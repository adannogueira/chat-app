import { Module } from '@nestjs/common';
import { APP_FILTER, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ZodSerializerInterceptor, ZodValidationPipe } from 'nestjs-zod';
import { AuthenticationModule } from '@/authentication/auth.module';
import { ConfigurationModule } from '@/configuration/configuration.module';
import { DatabaseModule } from '@/database/database.module';
import { ConversationModule } from '@/conversation/conversation.module';
import { MessageModule } from '@/message/message.module';
import { MessagingModule } from '@/messaging/messaging.module';
import { MetricsModule } from '@/metrics/metrics.module';
import { LoggerModule } from '@/logger/logger.module';
import { EventPublisherModule } from '@/shared/event-publisher.module';
import { ZodExceptionFilter } from '@/shared/filters/zod-exception.filter';
import { GlobalExceptionFilter } from '@/shared/filters/global-exception.filter';

@Module({
  imports: [
    EventEmitterModule.forRoot(),
    DatabaseModule,
    ConfigurationModule,
    EventPublisherModule,
    MetricsModule,
    LoggerModule,
    AuthenticationModule,
    ConversationModule,
    MessageModule,
    MessagingModule,
  ],
  controllers: [],
  providers: [
    { provide: APP_PIPE, useClass: ZodValidationPipe },
    { provide: APP_INTERCEPTOR, useClass: ZodSerializerInterceptor },
    { provide: APP_FILTER, useClass: GlobalExceptionFilter },
    { provide: APP_FILTER, useClass: ZodExceptionFilter },
  ],
})
export class AppModule {}
