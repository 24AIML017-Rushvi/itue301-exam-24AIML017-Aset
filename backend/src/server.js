import 'dotenv/config';
import app from './app.js';
import { connectDatabase } from './config/db.js';

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  try {
    await connectDatabase();
    console.log('Connected to MongoDB via Mongoose.');

    app.listen(PORT, () => {
      console.log(`SwiftParcel API server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start SwiftParcel server:', err.message);
    process.exit(1);
  }
}

startServer();
