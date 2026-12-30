import express from 'express';
import { createApp } from './lib/app.mjs';
import { createStore } from './lib/db.mjs';

const port = Number(process.env.PORT || 3000);
const store = await createStore();
const app = await createApp({ store });

if (!process.env.VERCEL) {
  app.listen(port, '0.0.0.0', () => {
    console.log(`LedgerFlow listening on http://127.0.0.1:${port}`);
  });
}

export default app;
void express;
