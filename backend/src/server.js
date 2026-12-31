import 'dotenv/config';
import { createServer } from 'node:http';
import { app } from './app.js';
import { migrate } from './db/migrate.js';
import { initSocket } from './utils/realtime.js';

const port = process.env.PORT || 5000;

try {
  await migrate();
  const server = createServer(app);
  initSocket(server);
  server.listen(port, () => console.log(`API running on http://localhost:${port}`));
} catch (error) {
  console.error('Startup failed:', error.message || error.code);
  process.exit(1);
}