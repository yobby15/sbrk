import app from './app.js';
import { env } from './config/env.js';

app.listen(env.port, (error) => {
  if (error) {
    const reason = error.code === 'EADDRINUSE'
      ? `Port ${env.port} sudah digunakan. Hentikan server lama atau gunakan PORT lain.`
      : error.message;
    console.error(`API gagal dijalankan: ${reason}`);
    process.exitCode = 1;
    return;
  }

  const mode = env.dummy ? ' (mode dummy)' : '';
  console.log(`API berjalan di http://localhost:${env.port}${mode}`);
});
