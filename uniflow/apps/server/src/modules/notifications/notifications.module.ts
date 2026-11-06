import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { NotificationsController } from './notifications.controller.js';
import { NotificationsService } from './notifications.service.js';
import { FcmService } from './fcm.service.js';
import { ReminderWorker } from './reminder-worker.js';

@Module({
  imports: [AuthModule],
  controllers: [NotificationsController],
  providers: [NotificationsService, FcmService, ReminderWorker],
  exports: [NotificationsService],
})
export class NotificationsModule {}
