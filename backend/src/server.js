import 'dotenv/config';
import { app } from './app.js';
import { migrate } from './db/migrate.js';

const port = process.env.PORT || 5000;

try {
  await migrate();
  app.listen(port, () => console.log(`API running on http://localhost:${port}`));
} catch (error) {
  console.error('Startup failed:', error.message || error.code);
  process.exit(1);
}
