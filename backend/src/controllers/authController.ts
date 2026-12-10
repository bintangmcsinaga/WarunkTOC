import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { Admin } from '../models/Admin.js';
import { AuthenticatedRequest, signAdminToken } from '../middleware/auth.js';
import { AppError } from '../services/stockService.js';
import { env } from '../config/env.js';

const loginSchema = z.object({
  username: z.string().trim().min(1, 'Username wajib diisi.'),
  password: z.string().min(1, 'Password wajib diisi.'),
});

export async function adminLogin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { username, password } = loginSchema.parse(req.body);
    const admin = await Admin.findOne({ username: username.toLowerCase() });

    if (!admin) {
      throw new AppError('Username atau password salah.', 401, 'INVALID_CREDENTIALS');
    }

    const passwordValid = await bcrypt.compare(password, admin.password);
    if (!passwordValid) {
      throw new AppError('Username atau password salah.', 401, 'INVALID_CREDENTIALS');
    }

    const payload = {
      id: admin._id.toString(),
      username: admin.username,
      role: admin.role,
    };

    const token = signAdminToken(payload);

    res.cookie('wtoc_admin_token', token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.nodeEnv === 'production',
      maxAge: 12 * 60 * 60 * 1000,
    });

    res.json({
      success: true,
      data: {
        token,
        admin: payload,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function adminLogout(_req: Request, res: Response): Promise<void> {
  res.clearCookie('wtoc_admin_token', {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.nodeEnv === 'production',
  });
  res.json({
    success: true,
    message: 'Berhasil keluar dari sesi admin.',
  });
}

export async function adminMe(req: AuthenticatedRequest, res: Response): Promise<void> {
  res.json({
    success: true,
    data: {
      admin: req.admin,
    },
  });
}
