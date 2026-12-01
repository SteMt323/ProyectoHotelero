import { createRoot } from 'react-dom/client'
import { useEffect } from 'react'
import { Layout } from './components/Layout'
import { loadContent, path } from './content'
import type { Content } from './content'
import { Booking, Contact, Promotions, RoomDetail, Rooms, Services } from './views/HotelPages'
import { Home } from './views/Home'
import './style.css'

function Site({ view, content }: { view: string; content: Content }) {
  const { hotel, rooms, services, offers } = content
  const room = view.startsWith('habitacion:') ? rooms.find((item) => item.id === view.slice('habitacion:'.length)) : undefined
  useEffect(() => {
    if (room) document.title = room.name + ' | ' + hotel.name
    const hash = window.location.hash.slice(1)
    if (hash) {
      try {
        document.getElementById(decodeURIComponent(hash))?.scrollIntoView()
      } catch {
        // An invalid encoded fragment has no matching destination.
      }
    }
  }, [hotel.name, room])

  return (
    <Layout hotel={hotel} view={view}>
      {view === 'inicio' && <Home content={content} />}
      {view === 'habitaciones' && <Rooms rooms={rooms} />}
      {view === 'servicios' && <Services services={services} />}
      {view === 'promociones' && <Promotions offers={offers} />}
      {view === 'reservaciones' && <Booking content={content} />}
      {view === 'contacto' && <Contact hotel={hotel} />}
      {view.startsWith('habitacion:') && (room
        ? <RoomDetail room={room} rooms={rooms} />
        : <section className="wrap page-intro"><h1>Habitación no encontrada</h1><a className="button primary" href={path('habitaciones/')}>Ver habitaciones</a></section>)}
    </Layout>
  )
}

const mount = document.getElementById('root')

if (mount) {
  const root = createRoot(mount)
  const view = mount.dataset.view ?? 'inicio'
  root.render(<main className="load-message" aria-live="polite"><p>Cargando Bruma del Pacífico…</p></main>)
  loadContent().then((content) => {
    root.render(<Site view={view} content={content} />)
  }).catch(() => {
    root.render(<main className="load-message"><h1>El contenido no está disponible</h1><p>Recarga la página para intentarlo de nuevo.</p><button className="button primary" onClick={() => window.location.reload()}>Recargar</button></main>)
  })
}
