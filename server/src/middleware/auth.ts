import { Request, Response, NextFunction } from 'express';
import { supabase } from '../lib/supabase';
import { Role } from '../types/database';

/**
 * Verifies the Bearer JWT from the Authorization header.
 * Attaches req.user and req.userRole on success.
 * Returns 401 if the token is missing or invalid.
 */
export async function authenticate(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or malformed Authorization header' });
  }

  const token = authHeader.slice(7);
  const { data, error } = await supabase.auth.getUser(token);

  if (error || !data.user) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }

  // Fetch the profile row to get the application-level role
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', data.user.id)
    .single<{ role: Role }>();

  req.user = data.user;
  req.userRole = profile?.role ?? 'customer';
  next();
}

/**
 * Returns middleware that blocks access unless the user has one of the
 * specified roles. Must be used after `authenticate`.
 */
export function requireRole(...roles: Role[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }
    if (!req.userRole || !roles.includes(req.userRole)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    next();
  };
}
