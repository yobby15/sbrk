import type { ImgHTMLAttributes } from 'react'

const icons: Record<string, string> = {
  pin: 'pin.svg', users: 'users.svg', ac: 'ac.svg', plug: 'plug.svg', projector: 'projector.svg',
  person: 'person.svg', calendar: 'calendar.svg', clock: 'clock.svg', grid: 'grid.svg',
  grid_on: 'grid_on.svg', history: 'history.svg', history_on: 'history_on.svg', logout: 'logout.svg',
  back: 'back.svg', building: 'building.svg', clockb: 'clockb.svg', pencil: 'pencil.svg',
  check: 'check.svg', date: 'date.svg', chevron: 'chevron.svg', bnav: 'bnav.svg', bnav_off: 'bnav_off.svg', person_off: 'person_off.svg',
  stotal: 'stotal.svg', sok: 'sok.svg', sno: 'sno.svg', search: 'search.svg', plus: 'plus.svg',
  pen: 'pen.svg', power: 'power.svg', trash: 'trash.svg', prev: 'prev.svg', next: 'next.svg',
  powerbig: 'powerbig.svg', form: 'form.svg', info: 'info.svg', danger: 'danger.svg', exit: 'exit.svg',
}

export function Icon({ name, className = 'h-4 w-4', ...props }: { name: string } & ImgHTMLAttributes<HTMLImageElement>) {
  return <img src={`/assets/${icons[name] ?? 'info.svg'}`} alt="" aria-hidden="true" className={`shrink-0 object-contain ${className}`} {...props} />
}
