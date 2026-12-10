import mongoose, { Schema, Document, Types } from 'mongoose';

export type StockLogType = 'IN' | 'OUT' | 'SET';

export interface IStockLog extends Document {
  productId: Types.ObjectId;
  productName: string;
  type: StockLogType;
  quantity: number;
  previousStock: number;
  currentStock: number;
  reason: string;
  referenceId?: Types.ObjectId | null;
  actor: string;
  createdAt: Date;
}

const stockLogSchema = new Schema<IStockLog>(
  {
    productId: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
      index: true,
    },
    productName: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ['IN', 'OUT', 'SET'],
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 0,
    },
    previousStock: {
      type: Number,
      required: true,
      min: 0,
    },
    currentStock: {
      type: Number,
      required: true,
      min: 0,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    referenceId: {
      type: Schema.Types.ObjectId,
      default: null,
    },
    actor: {
      type: String,
      default: 'system',
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: 'stock_logs',
  }
);

stockLogSchema.index({ createdAt: -1 });

export const StockLog = mongoose.model<IStockLog>('StockLog', stockLogSchema);
