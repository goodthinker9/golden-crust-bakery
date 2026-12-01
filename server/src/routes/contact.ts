import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { submitContact, subscribeNewsletter } from '../controllers/contactController';

// Tight rate limit for write endpoints
const writeLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,  // 1 hour
  max: 5,
  message: { error: 'Too many submissions from this IP, please try again later.' },
});

const newsletterLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 3,
  message: { error: 'Too many requests.' },
});

const router = Router();

router.post('/contact', writeLimiter, submitContact);
router.post('/newsletter', newsletterLimiter, subscribeNewsletter);

export default router;
