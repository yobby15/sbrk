import { useSyncExternalStore } from 'react'

// Sama dengan batas md Tailwind. Ikuti perubahan ukuran dan orientasi browser.
const mobile = window.matchMedia('(width < 48rem)')

function subscribe(listener: () => void) {
  mobile.addEventListener('change', listener)
  return () => mobile.removeEventListener('change', listener)
}

export const useMobile = () => useSyncExternalStore(subscribe, () => mobile.matches)
