import { randomUUID } from 'node:crypto';
import pino from 'pino';
import pinoHttp from 'pino-http';
import type { IncomingMessage } from 'node:http';

/**
 * Structured JSON logging with pino.
 *
 * Request logs carry a request id (from `x-request-id` when a proxy supplies
 * one, otherwise generated here). Authorization headers, cookies and response
 * Set-Cookie headers are redacted — no tokens, keys or passwords are logged.
 */
export const logger = pino({
  level: process.env.LOG_LEVEL ?? (process.env.NODE_ENV === 'test' ? 'silent' : 'info'),
  base: { service: 'golden-crust-api', env: process.env.NODE_ENV ?? 'development' },
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'res.headers["set-cookie"]',
      '*.password',
      '*.token',
    ],
    censor: '[redacted]',
  },
});

export const requestLogger = pinoHttp({
  logger,
  genReqId: (req: IncomingMessage) => {
    const supplied = req.headers['x-request-id'];
    return (Array.isArray(supplied) ? supplied[0] : supplied) || randomUUID();
  },
  // Log only what is useful for tracing; never headers or bodies.
  serializers: {
    req(req) {
      return { id: req.id, method: req.method, url: req.url };
    },
    res(res) {
      return { statusCode: res.statusCode };
    },
    err(err) {
      return { type: err.type, message: err.message };
    },
  },
  autoLogging: {
    // Uptime checks would otherwise dominate the log.
    ignore: (req) => req.url === '/health' || req.url === '/health/ready',
  },
  customProps: (req, res) => ({ requestId: req.id, statusCode: res.statusCode }),
});
