import { isTimeOverlap } from '../modules/pemesanan/bentrok.js';
import { hashPassword } from '../utils/password.js';
import { dateTimeInJakarta, timeToMinutes } from '../utils/time.js';
import { accounts, rooms } from './seedData.js';

const users = [];
let nextUserId = 1;
function insertUser({ username, nama, peran, password_hash }) {
  if (users.some((user) => user.username === username)) return undefined;
  const user = {
    user_id: nextUserId++,
    username,
    nama,
    peran,
    token_version: 0,
    password_hash,
  };
  users.push(user);
  return user;
}

for (const { password, ...account } of accounts) {
  insertUser({ ...account, password_hash: await hashPassword(password) });
}

const seededAt = new Date();
const storedRooms = new Map(rooms.map((room, index) => [
  index + 1,
  {
    ...room,
    ruang_id: index + 1,
    status_aktif: true,
    created_at: seededAt,
    updated_at: seededAt,
  },
]));
const bookings = new Map();
let nextRoomId = storedRooms.size + 1;
let nextBookingId = 1;

// Account, room and booking writes share a queue so their checks and writes
// cannot interleave, even when the service awaits several repository calls.
let pendingWrite = Promise.resolve();
function serializeWrite(operation) {
  const result = pendingWrite.then(operation);
  pendingWrite = result.catch(() => {});
  return result;
}

export const auth = {
  createStudent(input) {
    return serializeWrite(() => insertUser({ ...input, peran: 'USER' }));
  },
  listStudents() {
    return users.filter((user) => user.peran === 'USER')
      .sort((a, b) => a.nama.localeCompare(b.nama) || a.username.localeCompare(b.username));
  },
  updateStudent(userId, changes) {
    return serializeWrite(() => {
      const student = users.find((user) => user.user_id === userId && user.peran === 'USER');
      if (!student) return undefined;
      if (users.some((user) => user !== student && user.username === changes.username)) {
        throw Object.assign(new Error('NIM sudah terdaftar.'), { code: '23505' });
      }
      if (changes.username || changes.password_hash) student.token_version += 1;
      return Object.assign(student, changes);
    });
  },
  deleteStudent(userId) {
    return serializeWrite(() => {
      const index = users.findIndex((user) => user.user_id === userId && user.peran === 'USER');
      if (index < 0) return false;
      if ([...bookings.values()].some((booking) => booking.user_id === userId)) {
        throw Object.assign(new Error('Mahasiswa memiliki riwayat pemesanan.'), { code: '23503' });
      }
      users.splice(index, 1);
      return true;
    });
  },
  findByUsername(username) {
    const user = users.find((entry) => entry.username === username);
    return user && { ...user };
  },
  findById(userId) {
    const user = users.find((entry) => entry.user_id === userId);
    if (!user) return undefined;

    const { user_id, username, nama, peran, token_version } = user;
    return { user_id, username, nama, peran, token_version };
  },
  invalidateTokens(userId) {
    const user = users.find((entry) => entry.user_id === userId);
    if (!user) return false;

    user.token_version += 1;
    return true;
  },
};

function findConflict({ ruang_id, tanggal, jam_mulai, jam_selesai }) {
  return [...bookings.values()].find((booking) =>
    booking.ruang_id === ruang_id &&
    booking.tanggal === tanggal &&
    booking.status === 'AKTIF' &&
    isTimeOverlap(booking, { jam_mulai, jam_selesai }),
  );
}

function findRooms({ q, kapasitasMin, fasilitas, termasukNonaktif = false }) {
  const search = q.toLowerCase();
  return [...storedRooms.values()]
    .filter((room) =>
      (termasukNonaktif || room.status_aktif) &&
      [room.kode_ruang, room.nama_ruang, room.gedung]
        .some((value) => value.toLowerCase().includes(search)) &&
      room.kapasitas >= kapasitasMin &&
      fasilitas.every((item) => room.fasilitas.includes(item)),
    )
    .sort((a, b) => a.kode_ruang.localeCompare(b.kode_ruang));
}

function checkRoomCode(code, ruangId) {
  if ([...storedRooms.values()].some((room) => room.kode_ruang === code && room.ruang_id !== ruangId)) {
    // Use the same constraint codes handled by the room service in PostgreSQL mode.
    throw Object.assign(new Error('Kode ruangan sudah digunakan.'), { code: '23505' });
  }
}

export const ruangan = {
  findAll: findRooms,
  findById: (ruangId) => storedRooms.get(ruangId),
  create(input) {
    return serializeWrite(() => {
      checkRoomCode(input.kode_ruang);
      const now = new Date();
      const room = { ...input, ruang_id: nextRoomId++, created_at: now, updated_at: now };
      storedRooms.set(room.ruang_id, room);
      return room;
    });
  },
  update(ruangId, changes) {
    return serializeWrite(() => {
      const current = storedRooms.get(ruangId);
      if (!current) return undefined;

      const room = { ...current, ...changes, updated_at: new Date() };
      checkRoomCode(room.kode_ruang, ruangId);
      storedRooms.set(ruangId, room);
      return room;
    });
  },
  remove(ruangId) {
    return serializeWrite(() => {
      if ([...bookings.values()].some((booking) => booking.ruang_id === ruangId)) {
        throw Object.assign(new Error('Ruangan memiliki riwayat pemesanan.'), { code: '23503' });
      }
      return storedRooms.delete(ruangId) ? { ruang_id: ruangId } : undefined;
    });
  },
  findByIdForUpdate: (_transaction, ruangId) => storedRooms.get(ruangId),
  findAvailable({ tanggal, jamMulai, jamSelesai, q, kapasitasMin, fasilitas }) {
    return findRooms({ q, kapasitasMin, fasilitas })
      .filter((room) => !findConflict({
        ruang_id: room.ruang_id,
        tanggal,
        jam_mulai: jamMulai,
        jam_selesai: jamSelesai,
      }))
      .map(({ created_at, updated_at, ...room }) => room);
  },
};

function bookingStatus(booking, now) {
  if (booking.status !== 'AKTIF') return booking.status;
  return dateTimeInJakarta(booking.tanggal, booking.jam_selesai) < now ? 'SELESAI' : 'AKTIF';
}

function bookingDetails(booking, now = new Date()) {
  const { kode_ruang, nama_ruang, gedung, lantai } = storedRooms.get(booking.ruang_id);
  return {
    ...booking, kode_ruang, nama_ruang, gedung, lantai, status_tampil: bookingStatus(booking, now),
  };
}

function filterBookings({ status, dari, sampai }, matchesOwner) {
  const now = new Date();
  return [...bookings.values()]
    .filter((booking) =>
      matchesOwner(booking.user_id) &&
      (!dari || booking.tanggal >= dari) &&
      (!sampai || booking.tanggal <= sampai),
    )
    .map((booking) => bookingDetails(booking, now))
    .filter((booking) => status === 'semua' || booking.status_tampil.toLowerCase() === status);
}

export const pemesanan = {
  withTransaction: serializeWrite,
  lockRoomDate() {
    // The write queue already holds exclusive access.
  },
  lockAndCountActive(_transaction, userId) {
    const now = new Date();
    return [...bookings.values()].filter((booking) =>
      booking.user_id === userId && bookingStatus(booking, now) === 'AKTIF',
    ).length;
  },
  findOccupiedSlots(ruangId, tanggal) {
    const now = new Date();
    return [...bookings.values()]
      .filter((booking) =>
        booking.ruang_id === ruangId &&
        booking.tanggal === tanggal &&
        bookingStatus(booking, now) === 'AKTIF',
      )
      .sort((a, b) => timeToMinutes(a.jam_mulai) - timeToMinutes(b.jam_mulai))
      .map(({ jam_mulai, jam_selesai }) => ({ jam_mulai, jam_selesai }));
  },
  findConflict: (_transaction, input) => findConflict(input),
  insert(_transaction, input) {
    if ([...bookings.values()].some((booking) => booking.kode_booking === input.kode_booking)) {
      return undefined;
    }
    const booking = {
      ...input,
      booking_id: nextBookingId++,
      status: 'AKTIF',
      created_at: new Date(),
      cancelled_at: null,
    };
    bookings.set(booking.booking_id, booking);
    return booking;
  },
  findByUser(userId, filters) {
    return filterBookings(filters, (id) => id === userId)
      .sort((a, b) =>
        b.tanggal.localeCompare(a.tanggal) ||
        timeToMinutes(b.jam_mulai) - timeToMinutes(a.jam_mulai) ||
        b.booking_id - a.booking_id,
      );
  },
  findStudentBookings(filters) {
    const students = new Map(users.filter((u) => u.peran === 'USER').map((u) => [u.user_id, u]));
    return filterBookings(filters, (id) => students.has(id))
      .map((booking) => {
        const { nama, username } = students.get(booking.user_id);
        return { ...booking, nama, username };
      })
      .sort((a, b) => b.booking_id - a.booking_id);
  },
  countNewBookings(after) {
    const now = new Date();
    const students = new Set(users.filter((u) => u.peran === 'USER').map((u) => u.user_id));
    return [...bookings.values()].filter((booking) =>
      booking.booking_id > after && students.has(booking.user_id) && bookingStatus(booking, now) === 'AKTIF',
    ).length;
  },
  findByIdForUser(bookingId, userId) {
    const booking = bookings.get(bookingId);
    return booking?.user_id === userId ? bookingDetails(booking) : undefined;
  },
  findForUpdate(_transaction, bookingId) {
    const booking = bookings.get(bookingId);
    if (!booking) return undefined;

    return {
      ...bookingDetails(booking),
      peran_pemesan: auth.findById(booking.user_id).peran,
      sudah_mulai: dateTimeInJakarta(booking.tanggal, booking.jam_mulai) <= new Date(),
    };
  },
  cancel(_transaction, bookingId) {
    const booking = bookings.get(bookingId);
    if (booking?.status !== 'AKTIF') return undefined;

    const changes = { booking_id: bookingId, status: 'DIBATALKAN', cancelled_at: new Date() };
    bookings.set(bookingId, { ...booking, ...changes });
    return changes;
  },
  remove(_transaction, bookingId) {
    bookings.delete(bookingId);
  },
};
