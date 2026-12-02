import 'dotenv/config';
import dns from 'node:dns';
dns.setServers(['8.8.8.8', '1.1.1.1']);
import app from './app.js';
import { connectDatabase } from './config/db.js';

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET must be configured with at least 32 characters');
}

const port = Number(process.env.PORT) || 5000;
const server = app.listen(port, async () => {
  try {
    await connectDatabase();
    console.log(`Restaurant POS API listening on port ${port}`);
  } catch (error) {
    console.error('Failed to connect to MongoDB:', error.message);
    server.close(() => process.exit(1));
  }
});

export default app;
