import express from 'express';
import cors from 'cors';
import { config } from './config';
import { connectDB } from './db';
import { errorHandler, AppError } from './middleware/error';
import authRouter from './routes/auth';
import profileRouter from './routes/profile';
import foodsRouter from './routes/food';
import { router as recipesRouter } from './routes/recipes';
import { router as recommendationsRouter } from './routes/recommendations';
import { router as mealsRouter } from './routes/meals';
import { router as trackerRouter } from './routes/tracker';
import { router as pantryRouter } from './routes/pantry';
import { router as shoppingRouter } from './routes/shopping';
import { router as statisticsRouter } from './routes/statistics';
import { router as goalsRouter } from './routes/goals';
import { router as notificationsRouter } from './routes/notifications';
import { router as insightsRouter } from './routes/insights';
import { router as favoritesRouter } from './routes/favorites';
import { router as gamificationRouter } from './routes/gamification';
import { router as waterRouter } from './routes/water';
import { router as weightRouter } from './routes/weight';
import { router as challengesRouter } from './routes/challenges';

const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRouter);
app.use('/api/profile', profileRouter);
app.use('/api/foods', foodsRouter);
app.use('/api/recipes', recipesRouter);
app.use('/api/recommendations', recommendationsRouter);
app.use('/api/meals', mealsRouter);
app.use('/api/tracker', trackerRouter);
app.use('/api/pantry', pantryRouter);
app.use('/api/shopping', shoppingRouter);
app.use('/api/statistics', statisticsRouter);
app.use('/api/goals', goalsRouter);
app.use('/api/notifications', notificationsRouter);
app.use('/api/insights', insightsRouter);
app.use('/api/favorites', favoritesRouter);
app.use('/api/gamification', gamificationRouter);
app.use('/api/water', waterRouter);
app.use('/api/weight', weightRouter);
app.use('/api/challenges', challengesRouter);

app.use((_req, _res, next) => {
  next(new AppError(404, 'Route not found'));
});

app.use(errorHandler);

connectDB().then(() => {
  app.listen(config.port, () => {
    console.log(`Server running on port ${config.port}`);
  });
});
