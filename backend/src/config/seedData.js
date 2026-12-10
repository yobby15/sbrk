import './env.js';

export const accounts = [
  {
    username: process.env.SEED_ADMIN_USERNAME || 'admin',
    password: process.env.SEED_ADMIN_PASSWORD || 'Admin#12345',
    nama: 'Administrator Uji',
    peran: 'ADMIN',
  },
  {
    username: process.env.SEED_USER_USERNAME || '23051204126',
    password: process.env.SEED_USER_PASSWORD || 'Mahasiswa#12345',
    nama: 'Mahasiswa Uji',
    peran: 'USER',
  },
];

export const rooms = [
  {
    kode_ruang: 'GKB-101',
    nama_ruang: 'Ruang Kuliah 101',
    gedung: 'GKB',
    lantai: '1',
    kapasitas: 40,
    fasilitas: ['AC', 'Proyektor', 'Papan Tulis'],
  },
  {
    kode_ruang: 'GKB-102',
    nama_ruang: 'Ruang Kuliah 102',
    gedung: 'GKB',
    lantai: '1',
    kapasitas: 40,
    fasilitas: ['AC', 'Proyektor', 'Papan Tulis'],
  },
  {
    kode_ruang: 'GKB-201',
    nama_ruang: 'Ruang Kuliah 201',
    gedung: 'GKB',
    lantai: '2',
    kapasitas: 30,
    fasilitas: ['AC', 'Papan Tulis'],
  },
  {
    kode_ruang: 'GKB-202',
    nama_ruang: 'Ruang Kuliah 202',
    gedung: 'GKB',
    lantai: '2',
    kapasitas: 30,
    fasilitas: ['AC', 'Proyektor'],
  },
  {
    kode_ruang: 'LAB-TI-1',
    nama_ruang: 'Laboratorium Teknik Informatika 1',
    gedung: 'Gedung Laboratorium',
    lantai: '3',
    kapasitas: 25,
    fasilitas: ['AC', 'Proyektor', 'Stopkontak', 'Papan Tulis'],
  },
  {
    kode_ruang: 'LAB-TI-2',
    nama_ruang: 'Laboratorium Teknik Informatika 2',
    gedung: 'Gedung Laboratorium',
    lantai: '3',
    kapasitas: 25,
    fasilitas: ['AC', 'Proyektor', 'Stopkontak'],
  },
  {
    kode_ruang: 'AUD-1',
    nama_ruang: 'Auditorium Lantai 1',
    gedung: 'Gedung Serbaguna',
    lantai: '1',
    kapasitas: 120,
    fasilitas: ['AC', 'Proyektor', 'Sound System'],
  },
  {
    kode_ruang: 'RAPAT-1',
    nama_ruang: 'Ruang Rapat Fakultas',
    gedung: 'Gedung Dekanat',
    lantai: '2',
    kapasitas: 16,
    fasilitas: ['AC', 'TV', 'Papan Tulis'],
  },
];
