import { ArrowDown, ArrowRight, MapPin } from 'lucide-react'
import { media, path } from '../content'
import type { Content } from '../content'
import { QuickBooking } from '../components/Forms'
import { Photo, RoomCard, StayCta, TextLink } from '../components/Shared'

export function Home({ content }: { content: Content }) {
  const spotlight = content.offers[0]
  const restaurant = content.services.find((service) => service.id === 'restaurante')
  return (
    <>
      <div className="home-top">
        <section className="hero" aria-labelledby="hero-title">
          <img className="hero-image" src={media('hotel-pacifico.webp')}
            srcSet={media('hotel-pacifico-900.webp') + ' 900w, ' + media('hotel-pacifico.webp') + ' 1536w'}
            sizes="100vw" width="1536" height="1024" alt="" fetchPriority="high" />
          <div className="wrap hero-inner">
            <h1 id="hero-title">El Pacífico,<br /><em>a tu ritmo.</em></h1>
            <p>Un hotel boutique entre la bahía y las colinas de San Juan del Sur.</p>
            <a className="button light" href={path('habitaciones/')}>Explorar habitaciones <ArrowRight size={17} aria-hidden="true" /></a>
          </div>
          <a className="hero-location" href="#el-hotel"><MapPin size={15} aria-hidden="true" /> {content.hotel.location} <ArrowDown size={14} aria-hidden="true" /></a>
        </section>
        <div className="wrap booking-wrap">
          <QuickBooking maxGuests={Math.max(...content.rooms.map((room) => room.guests))} />
        </div>
      </div>

      <section className="wrap hotel-intro" id="el-hotel">
        <h2>Un rincón para<br className="desktop-break" /> bajar el ritmo.</h2>
        <div>
          <p>En las colinas de San Juan del Sur, Bruma del Pacífico mira hacia la bahía. Despierta con la luz entrando por la terraza, date un baño al mediodía y quédate a cenar cuando el sol caiga sobre el agua.</p>
          <TextLink href={path('servicios/')}>Conocer el hotel</TextLink>
        </div>
      </section>

      <section className="rooms-feature">
        <div className="wrap">
          <div className="section-heading">
            <div><h2>Habitaciones y suites</h2><p>Entre jardines tropicales y vistas abiertas al mar.</p></div>
            <TextLink href={path('habitaciones/')}>Ver todas las habitaciones</TextLink>
          </div>
          <div className="room-grid">{content.rooms.slice(0, 3).map((room) => <RoomCard key={room.id} room={room} />)}</div>
        </div>
      </section>

      <section className="wrap results-spread experience-spread">
        <div className="spread-photo photo-frame">
          <Photo image={restaurant?.image ?? 'restaurante.webp'} alt={restaurant?.imageAlt ?? 'Terraza abierta del restaurante'} />
        </div>
        <div className="spread-content">
          <h2>Entre la piscina<br /> y la costa.</h2>
          <p>Empieza la mañana en la terraza del restaurante, reserva un rato para la piscina y explora las playas del sur cuando te apetezca salir.</p>
          <TextLink href={path('servicios/')}>Descubrir servicios y experiencias</TextLink>
        </div>
      </section>

      {spotlight && (
        <section className="home-offer">
          <div className="wrap results-spread">
            <div className="spread-content">
              <h2>{spotlight.name}</h2>
              <p className="offer-tag">{spotlight.tag}</p>
              <p>{spotlight.description}</p>
              <a className="button primary" href={path('promociones/#' + encodeURIComponent(spotlight.id))}>Ver promoción <ArrowRight size={17} aria-hidden="true" /></a>
            </div>
            <div className="spread-photo wide-photo photo-frame"><Photo image={spotlight.image} alt={spotlight.imageAlt} /></div>
          </div>
        </section>
      )}

      <StayCta />
    </>
  )
}
