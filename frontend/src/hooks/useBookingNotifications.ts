import { useCallback, useEffect, useState } from 'react'
import { api } from '../services/api'

export function useBookingNotifications(adminId: number | null) {
  const key = `sbrk_booking_seen_${adminId}`
  const [seen, setSeen] = useState(() => adminId ? Number(localStorage.getItem(key)) || 0 : 0)
  const [count, setCount] = useState(0)

  useEffect(() => {
    if (!adminId) return
    let current = true
    let running = false
    // Ambil jumlah saja, tanpa mengunduh daftar dan identitas mahasiswa berkala.
    async function check() {
      if (document.hidden || running) return
      running = true
      try {
        const result = await api.newBookings(seen)
        if (current) setCount(result.total)
      } catch {
        // Pertahankan penanda terakhir sampai pemeriksaan berikutnya berhasil.
      } finally {
        running = false
      }
    }
    check()
    const timer = window.setInterval(check, 30_000)
    document.addEventListener('visibilitychange', check)
    return () => {
      current = false
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [adminId, seen])

  const markSeen = useCallback((id: number) => {
    if (!adminId || id <= seen) return
    localStorage.setItem(key, String(id))
    setSeen(id)
    setCount(0)
  }, [adminId, key, seen])

  return { count, markSeen }
}
