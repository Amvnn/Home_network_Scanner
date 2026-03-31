import express from 'express';
import cors from 'cors';
import { ScanStore } from './types/index';
import { scanRouter } from './routes/scan';
import { reportRouter } from './routes/report';

const app = express();

const FRONTEND_URL = process.env.FRONTEND_URL;
app.use(cors({
  origin: FRONTEND_URL ?? '*',
}));

app.use(express.json());

const scanStore: ScanStore = new Map();

app.use('/api/scan', scanRouter(scanStore));
app.use('/api/report', reportRouter(scanStore));

const PORT = parseInt(process.env.PORT ?? '3001', 10);
app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});

export default app;
