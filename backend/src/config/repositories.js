import { env } from './env.js';

const [auth, ruangan, pemesanan] = env.dummy
  ? await import('./memory.js').then((memory) => [memory.auth, memory.ruangan, memory.pemesanan])
  : await Promise.all([
    import('../modules/auth/auth.repository.js'),
    import('../modules/ruangan/ruangan.repository.js'),
    import('../modules/pemesanan/pemesanan.repository.js'),
  ]);

export { auth, ruangan, pemesanan };
