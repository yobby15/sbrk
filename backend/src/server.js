import app from './app.js';
import { env } from './config/env.js';

app.listen(env.port, () => {
  const mode = env.dummy ? ' (mode dummy)' : '';
  console.log(`API berjalan di http://localhost:${env.port}${mode}`);
});
