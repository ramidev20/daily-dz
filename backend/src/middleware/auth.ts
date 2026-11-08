import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';

export type Role = 'user' | 'moderator' | 'admin';
export interface AuthUser { id: string; role: Role }

declare module 'express-serve-static-core' {
  interface Request { user?: AuthUser }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = req.header('authorization')?.replace(/^Bearer /, '');
  if (!token) return res.status(401).json({ error: 'unauthenticated' });
  try {
    const p = jwt.verify(token, process.env.JWT_SECRET!) as { sub: string; role: Role };
    req.user = { id: p.sub, role: p.role };
    next();
  } catch {
    res.status(401).json({ error: 'invalid_token' });
  }
}

const rank: Record<Role, number> = { user: 0, moderator: 1, admin: 2 };

export const requireRole = (min: Role) => (req: Request, res: Response, next: NextFunction) =>
  requireAuth(req, res, () =>
    rank[req.user!.role] >= rank[min] ? next() : res.status(403).json({ error: 'forbidden' }),
  );
