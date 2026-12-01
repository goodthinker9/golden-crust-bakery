import { Request, Response, NextFunction } from 'express';
import { ZodSchema } from 'zod';

type Target = 'body' | 'query' | 'params';

/**
 * Returns Express middleware that validates req[target] against a Zod schema.
 * On success, the parsed (and coerced) value replaces the original.
 * On failure, passes a ZodError to the next error handler.
 */
export function validate(schema: ZodSchema, target: Target = 'body') {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req[target]);
    if (!result.success) return next(result.error);
    // Replace with the parsed/coerced value
    (req as unknown as Record<string, unknown>)[target] = result.data;
    next();
  };
}
