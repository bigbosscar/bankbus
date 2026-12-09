import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { RequestHandler } from 'express';
import { env } from '../env';
import { unauthorized } from './http';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      customerId?: number;
    }
  }
}

export const hashPassword = (plain: string) => bcrypt.hash(plain, 10);

export const verifyPassword = (plain: string, hash: string) => bcrypt.compare(plain, hash);

export function signToken(customerId: number): string {
  return jwt.sign({ sub: String(customerId) }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  });
}

/** Bearer JWT-г шалгаад req.customerId-г тавина. */
export const requireAuth: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization ?? '';
  const [scheme, token] = header.split(' ');

  if (scheme?.toLowerCase() !== 'bearer' || !token) {
    next(unauthorized('Authorization: Bearer <token> шаардлагатай'));
    return;
  }

  try {
    const payload = jwt.verify(token, env.jwtSecret) as jwt.JwtPayload;
    const customerId = Number(payload.sub);
    if (!Number.isInteger(customerId)) {
      next(unauthorized('Токен хүчингүй'));
      return;
    }
    req.customerId = customerId;
    next();
  } catch {
    next(unauthorized('Токен хүчингүй эсвэл хугацаа дууссан'));
  }
};

/** requireAuth-ийн дараа дуудагдана. */
export function customerId(req: { customerId?: number }): number {
  if (!req.customerId) throw unauthorized();
  return req.customerId;
}
