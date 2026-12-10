import mongoose, { Schema, Document, Types } from 'mongoose';

export type NotificationEventType = 'order_created' | 'order_cancelled' | 'low_stock';
export type NotificationStatus = 'pending' | 'sent' | 'failed';

export interface INotificationLog extends Document {
  orderId?: Types.ObjectId | null;
  productId?: Types.ObjectId | null;
  eventType: NotificationEventType;
  channel: 'telegram';
  message: string;
  status: NotificationStatus;
  attempts: number;
  lastError: string | null;
  sentAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const notificationLogSchema = new Schema<INotificationLog>(
  {
    orderId: {
      type: Schema.Types.ObjectId,
      ref: 'Order',
      default: null,
      index: true,
    },
    productId: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
      default: null,
    },
    eventType: {
      type: String,
      enum: ['order_created', 'order_cancelled', 'low_stock'],
      required: true,
    },
    channel: {
      type: String,
      enum: ['telegram'],
      default: 'telegram',
    },
    message: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'sent', 'failed'],
      default: 'pending',
      index: true,
    },
    attempts: {
      type: Number,
      default: 0,
    },
    lastError: {
      type: String,
      default: null,
    },
    sentAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: 'notification_logs',
  }
);

notificationLogSchema.index({ createdAt: -1 });

export const NotificationLog = mongoose.model<INotificationLog>(
  'NotificationLog',
  notificationLogSchema
);
