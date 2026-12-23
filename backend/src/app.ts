import express from 'express';
import { createAdminRouter } from './routes/admin.ts';
import { createAuthRouter } from './routes/auth.ts';
import { createMyListingsRouter } from './routes/myListings.ts';
import { createPublicListingsRouter } from './routes/publicListings.ts';
import { createBotRouter } from './routes/bot.ts';
import { db } from './services/database.ts';

const app = express();

app.use(express.json());

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok' });
});

app.use('/api/auth', createAuthRouter(db));
app.use('/api/annonces', createPublicListingsRouter(db));
app.use('/api/my/annonces', createMyListingsRouter(db));
app.use('/api/admin', createAdminRouter(db));

app.use('/internal/bot', createBotRouter(db));

export default app;
