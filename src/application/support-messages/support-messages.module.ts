import { Module } from '@nestjs/common';
import { SupportMessagesService } from './support-messages.service';

@Module({
  providers: [SupportMessagesService],
  exports: [SupportMessagesService],
})
export class SupportMessagesModule {}
