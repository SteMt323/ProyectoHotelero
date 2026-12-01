import { ArrowRight, ArrowUpRight, Menu, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { bookingPath, path } from '../content'
import type { Hotel } from '../content'

const links = [
  ['Inicio', '', 'inicio'],
  ['Habitaciones', 'habitaciones/', 'habitaciones'],
  ['Servicios', 'servicios/', 'servicios'],
  ['Promociones', 'promociones/', 'promociones'],
  ['Contacto', 'contacto/', 'contacto'],
] as const

function Brand({ name }: { name: string }) {
  return (
    <a className="brand" href={path()}>
      <svg viewBox="0 0 40 40" width="39" height="39" fill="none" aria-hidden="true">
        <path d="M4 26h32M8 32h24M10 22a10 10 0 0 1 20 0M20 5v4M7 12l3 3m23-3-3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
      <span className="brand-wordmark">{name}<small>Hotel boutique</small></span>
      <span className="sr-only">, inicio</span>
    </a>
  )
}

function Header({ hotel, view }: { hotel: Hotel; view: string }) {
  const [open, setOpen] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  const active = view.startsWith('habitacion:') ? 'habitaciones' : view

  useEffect(() => {
    if (!open) return
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false)
        toggle.current?.focus()
      }
    }
    document.addEventListener('keydown', closeOnEscape)
    return () => document.removeEventListener('keydown', closeOnEscape)
  }, [open])

  return (
    <header className="site-header">
      <a className="skip-link" href="#contenido">Saltar al contenido</a>
      <div className="wrap header-inner">
        <Brand name={hotel.name} />
        <button className="menu-button" type="button" ref={toggle} aria-expanded={open} aria-controls="menu-principal"
          aria-label={open ? 'Cerrar menú' : 'Abrir menú'} onClick={() => setOpen(!open)}>
          {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>
        <nav className={open ? 'header-nav is-open' : 'header-nav'} id="menu-principal" aria-label="Navegación principal">
          {links.map(([label, href, key]) => (
            <a key={key} href={path(href)} aria-current={active === key ? (active === view ? 'page' : 'location') : undefined}>{label}</a>
          ))}
          <a className="button primary mobile-book" href={bookingPath()} aria-current={active === 'reservaciones' ? 'page' : undefined}>
            Reservar <ArrowUpRight aria-hidden="true" size={16} />
          </a>
        </nav>
        <a className="button primary header-book" href={bookingPath()} aria-current={active === 'reservaciones' ? 'page' : undefined}>
          Reservar <ArrowUpRight aria-hidden="true" size={16} />
        </a>
      </div>
    </header>
  )
}

function Footer({ hotel }: { hotel: Hotel }) {
  return (
    <footer className="site-footer">
      <div className="wrap footer-main">
        <div><Brand name={hotel.name} /><p>{hotel.location}</p></div>
        <nav aria-label="Explorar el hotel">
          <h2>Explorar</h2>
          {links.slice(1).map(([label, href]) => <a key={href} href={path(href)}>{label}</a>)}
        </nav>
        <div>
          <h2>Recepción</h2>
          <p>{hotel.hours}</p>
          <a href={path('contacto/')}>Información de contacto <ArrowRight aria-hidden="true" size={15} /></a>
        </div>
      </div>
      <div className="wrap footer-bottom">
        <p>{hotel.name}</p>
        <p>Hotel ficticio · Proyecto académico</p>
      </div>
    </footer>
  )
}

export function Layout({ hotel, view, children }: { hotel: Hotel; view: string; children: ReactNode }) {
  return (
    <>
      <Header hotel={hotel} view={view} />
      <main id="contenido" tabIndex={-1}>{children}</main>
      <Footer hotel={hotel} />
    </>
  )
}
