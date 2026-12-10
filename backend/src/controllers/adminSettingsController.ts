import { Response, NextFunction } from 'express';
import { z } from 'zod';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { Setting } from '../models/Setting.js';
import { NotificationLog } from '../models/NotificationLog.js';
import { deliverNotificationLog } from '../services/telegramService.js';
import { isCloudinaryConfigured, isTelegramConfigured } from '../config/env.js';

const updateSettingsSchema = z.object({
  storeName: z.string().trim().min(1).max(100).optional(),
  tagline: z.string().trim().max(200).optional(),
  description: z.string().trim().max(600).optional(),
  address: z.string().trim().max(300).optional(),
  openingHours: z.string().trim().max(150).optional(),
  contactInfo: z.string().trim().max(200).optional(),
  isAcceptingOrders: z.boolean().optional(),
  announcement: z.string().trim().max(300).optional(),
});

export async function getAdminSettings(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const existingSetting = await Setting.findOne({ key: 'warung_toc_main' }).lean();
    const setting = existingSetting ?? (await Setting.create({ key: 'warung_toc_main' }));

    const recentLogs = await NotificationLog.find().sort({ createdAt: -1 }).limit(25).lean();

    res.json({
      success: true,
      data: {
        store: {
          storeName: setting.storeName,
          tagline: setting.tagline,
          description: setting.description,
          address: setting.address,
          openingHours: setting.openingHours,
          contactInfo: setting.contactInfo,
          isAcceptingOrders: setting.isAcceptingOrders,
          announcement: setting.announcement,
        },
        integrations: {
          telegramConfigured: isTelegramConfigured,
          imageStorage: isCloudinaryConfigured ? 'cloudinary' : 'local',
        },
        recentNotifications: recentLogs.map((n) => ({
          id: n._id.toString(),
          orderId: n.orderId ? n.orderId.toString() : null,
          eventType: n.eventType,
          status: n.status,
          attempts: n.attempts,
          lastError: n.lastError,
          sentAt: n.sentAt,
          createdAt: n.createdAt,
        })),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateAdminSettings(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = updateSettingsSchema.parse(req.body);
    const updated = await Setting.findOneAndUpdate(
      { key: 'warung_toc_main' },
      { $set: parsed },
      { new: true, upsert: true }
    ).lean();

    res.json({
      success: true,
      data: {
        storeName: updated!.storeName,
        tagline: updated!.tagline,
        description: updated!.description,
        address: updated!.address,
        openingHours: updated!.openingHours,
        contactInfo: updated!.contactInfo,
        isAcceptingOrders: updated!.isAcceptingOrders,
        announcement: updated!.announcement,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function retryNotificationLogById(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;
    const result = await deliverNotificationLog(id);
    res.json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}
