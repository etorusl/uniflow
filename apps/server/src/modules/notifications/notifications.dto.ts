import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, Length, Max, Min } from 'class-validator';

export const PUSH_TRANSPORTS = ['ANDROID'] as const;
export type PushTransportValue = (typeof PUSH_TRANSPORTS)[number];

export class ReminderSettingsInputDto {
  @ApiProperty() @IsBoolean() enabled!: boolean;
  @ApiProperty({ minimum: 1, maximum: 10080 })
  @IsInt()
  @Min(1)
  @Max(10080)
  minutesBefore!: number;
}

export class ReminderSettingsDto extends ReminderSettingsInputDto {
  @ApiProperty() androidAvailable!: boolean;
  @ApiProperty({ enum: PUSH_TRANSPORTS, isArray: true }) subscribed!: PushTransportValue[];
}

export class RegisterPushDto {
  @ApiProperty({ enum: PUSH_TRANSPORTS }) @IsIn(PUSH_TRANSPORTS) transport!: PushTransportValue;
  @ApiProperty({ description: 'Токен FCM устройства Android.', minLength: 20, maxLength: 1024 })
  @IsString()
  @Length(20, 1024)
  address!: string;
  @ApiPropertyOptional({ description: 'Обновляет только активную подписку текущей сессии.' })
  @IsOptional()
  @IsBoolean()
  refreshOnly?: boolean;
}

export class NotificationNoticeDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ enum: ['PERSONAL', 'GROUP'] }) kind!: 'PERSONAL' | 'GROUP';
  @ApiProperty({ format: 'uuid' }) taskId!: string;
  @ApiProperty({ type: String, format: 'uuid', nullable: true }) groupId!: string | null;
  @ApiProperty({ type: String, format: 'date-time' }) scheduledAt!: string;
  @ApiProperty({ type: String, format: 'date-time' }) createdAt!: string;
  @ApiProperty({ type: String, format: 'date-time', nullable: true }) readAt!: string | null;
}

export class NotificationInboxDto {
  @ApiProperty({ type: [NotificationNoticeDto] }) items!: NotificationNoticeDto[];
  @ApiProperty() unreadCount!: number;
}
