import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import * as contactService from '../services/contactService';

const contactSchema = z.object({
  name:    z.string().min(1).max(100),
  email:   z.string().email(),
  subject: z.string().min(1).max(200),
  message: z.string().min(10).max(2000),
});

const newsletterSchema = z.object({
  email: z.string().email(),
});

export async function submitContact(req: Request, res: Response, next: NextFunction) {
  try {
    const data = contactSchema.parse(req.body);
    await contactService.saveContactMessage(data);
    res.status(201).json({ message: 'Message received — we\'ll be in touch within 24 hours.' });
  } catch (err) {
    next(err);
  }
}

export async function subscribeNewsletter(req: Request, res: Response, next: NextFunction) {
  try {
    const { email } = newsletterSchema.parse(req.body);
    await contactService.saveNewsletterSubscriber(email);
    res.status(201).json({ message: 'You\'re subscribed — look out for our next dispatch.' });
  } catch (err) {
    next(err);
  }
}
