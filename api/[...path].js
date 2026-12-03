import app from '../app.js';
import { connectDatabase } from '../config/db.js';

export default async function handler(req, res) {
  const pathname = new URL(req.url, 'http://localhost').pathname;

  if (pathname === '/api/health') {
    return app(req, res);
  }

  try {
    await connectDatabase();
  } catch (error) {
    console.error('Failed to connect to MongoDB:', error.message);
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    return res.end(JSON.stringify({
      success: false,
      message: 'Database unavailable',
      errors: []
    }));
  }

  return app(req, res);
}
