import { User } from '@supabase/supabase-js';
import { Role } from './database';

declare global {
  namespace Express {
    interface Request {
      user?: User;
      userRole?: Role;
    }
  }
}
