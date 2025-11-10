import { Module, Global } from '@nestjs/common';
import { DomainEventPublisher } from '@/messaging/application/domain-event-publisher.service';

@Global()
@Module({
  providers: [DomainEventPublisher],
  exports: [DomainEventPublisher],
})
export class EventPublisherModule {}
