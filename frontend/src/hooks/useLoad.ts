import { useEffect, useState } from 'react'
import { errorText } from '../services/api'

// Memuat data dari API. Kirim null bila data belum dibutuhkan.
export function useLoad<T>(load: (() => Promise<T>) | null, deps: unknown[]) {
  const [state, setState] = useState<{ data?: T; loading: boolean; error: string }>({ loading: !!load, error: '' })
  const [tick, setTick] = useState(0)
  useEffect(() => {
    if (!load) { setState({ loading: false, error: '' }); return }
    let current = true
    setState({ loading: true, error: '' })
    load().then(
      data => { if (current) setState({ data, loading: false, error: '' }) },
      error => { if (current) setState({ loading: false, error: errorText(error) }) },
    )
    return () => { current = false }
  }, [...deps, tick])
  return { ...state, reload: () => setTick(t => t + 1) }
}
