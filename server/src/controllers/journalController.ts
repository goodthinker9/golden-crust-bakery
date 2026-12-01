import { Request, Response, NextFunction } from 'express';
import * as journalService from '../services/journalService';

export async function listPosts(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await journalService.getJournalPosts();
    res.json({ data });
  } catch (err) {
    next(err);
  }
}

export async function getPost(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await journalService.getJournalPostBySlug(req.params.slug as string);
    if (!data) return res.status(404).json({ error: 'Post not found' });
    res.json({ data });
  } catch (err) {
    next(err);
  }
}
