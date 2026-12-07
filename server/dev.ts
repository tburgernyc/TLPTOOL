import 'dotenv/config';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import health from '../api/health.js';
import intro from '../api/intro.js';
import reading from '../api/reading.js';
import transits from '../api/transits.js';

async function main(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '256kb' }));
  app.get('/api/health', health);
  app.post('/api/transits', transits);
  app.post('/api/intro', intro);
  app.post('/api/reading', reading);

  const vite = await createViteServer({ server: { middlewareMode: true }, appType: 'spa' });
  app.use(vite.middlewares);

  const port = Number(process.env.PORT ?? 3000);
  app.listen(port, () => {
    console.info(`TLPTOOL dev server: http://localhost:${port}`);
    if (!process.env.ANTHROPIC_API_KEY) console.warn('ANTHROPIC_API_KEY is not set: intro and reading generation will return a clear error.');
  });
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
