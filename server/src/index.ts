import 'dotenv/config';
import app from './app';
import { logger } from './lib/logger';

const PORT = Number(process.env.PORT ?? 4000);

app.listen(PORT, () => {
  logger.info(
    { port: PORT, env: process.env.NODE_ENV ?? 'development' },
    `Golden Crust API listening on http://localhost:${PORT}`
  );
  logger.info({ port: PORT }, `Health: http://localhost:${PORT}/health  ·  Ready: /health/ready`);
});
