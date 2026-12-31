import { createCoachServer } from './coach.js';

const port = Number(process.env.PORT ?? 8787);
const host = process.env.HOST ?? '127.0.0.1';
const server = createCoachServer({
  apiKey: process.env.OPENAI_API_KEY,
  model: process.env.OPENAI_MODEL,
  allowedOrigin: process.env.ALLOWED_ORIGIN,
});

server.listen(port, host, () => {
  console.log(`Arcform coach API listening on http://${host}:${port}`);
  if (!process.env.OPENAI_API_KEY || !process.env.OPENAI_MODEL) {
    console.warn('Coach requests will return 503 until OPENAI_API_KEY and OPENAI_MODEL are configured.');
  }
});

server.on('error', (error) => {
  console.error('Arcform coach API could not start:', error.message);
  process.exitCode = 1;
});
