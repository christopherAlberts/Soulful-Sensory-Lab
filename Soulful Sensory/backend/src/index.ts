import express from 'express';
import cors from 'cors';
import { authRouter } from './routes/auth';
import { usersRouter } from './routes/users';
import { questionsRouter } from './routes/questions';
import { codesRouter } from './routes/codes';
import { questionnaireRouter } from './routes/questionnaire';
import { reportsRouter } from './routes/reports';
import { paymentsRouter, webhookHandler } from './routes/payments';
import { adminRouter } from './routes/admin';
import { therapistRouter } from './routes/therapist';
import { errorHandler } from './middleware/errorHandler';

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors({
  origin: process.env.FRONTEND_URL || 'https://soulfulsensorylab.streblainnovations.com',
  credentials: true
}));

// Stripe webhook needs raw body - must be before express.json()
app.post('/api/payments/webhook', express.raw({ type: 'application/json' }), webhookHandler);

app.use(express.json());

app.use('/api/auth', authRouter);
app.use('/api/users', usersRouter);
app.use('/api/questions', questionsRouter);
app.use('/api/codes', codesRouter);
app.use('/api/questionnaire', questionnaireRouter);
app.use('/api/reports', reportsRouter);
app.use('/api/payments', paymentsRouter);
app.use('/api/admin', adminRouter);
app.use('/api/therapist', therapistRouter);

app.get('/api/health', (_, res) => res.json({ status: 'ok' }));

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Soulful Sensory API running on port ${PORT}`);
});
