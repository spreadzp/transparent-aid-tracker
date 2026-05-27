import { NotificationType } from '../../../generated/prisma/client';

export class NotificationResponseDto {
  id!: string;
  userId!: string;
  type!: NotificationType;
  title!: string;
  message!: string;
  isRead!: boolean;
  createdAt!: Date;
  updatedAt!: Date;
}
