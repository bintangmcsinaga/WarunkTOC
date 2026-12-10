import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { Admin } from '../models/Admin.js';

export interface AuthAdminPayload {
  id: string;
  username: string;
  role: 'admin';
}

export interface AuthenticatedRequest extends Request {
  admin?: AuthAdminPayload;
}

export function signAdminToken(payload: AuthAdminPayload): string {
  return jwt.sign(payload, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  });
}

export async function requireAdminAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    let token = '';

    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
    } else if (req.cookies?.wtoc_admin_token) {
      token = String(req.cookies.wtoc_admin_token);
    }

    if (!token) {
      res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Autentikasi admin diperlukan. Silakan login terlebih dahulu.',
        },
      });
      return;
    }

    const decoded = jwt.verify(token, env.jwtSecret) as AuthAdminPayload;
    const admin = await Admin.findById(decoded.id).select('_id username role');
    if (!admin) {
      res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Sesi admin tidak valid. Silakan login kembali.',
        },
      });
      return;
    }

    req.admin = {
      id: admin._id.toString(),
      username: admin.username,
      role: admin.role,
    };
    next();
  } catch {
    res.status(401).json({
      success: false,
      error: {
        code: 'INVALID_TOKEN',
        message: 'Sesi telah berakhir atau token tidak valid. Silakan login kembali.',
      },
    });
  }
}
