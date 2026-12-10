import express from 'express';
import { createAuthRouter } from './routes/auth.ts';
import { db } from './services/database.ts';

const app = express();

app.use(express.json());

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok' });
});

app.use('/api/auth', createAuthRouter(db));

export default app;
