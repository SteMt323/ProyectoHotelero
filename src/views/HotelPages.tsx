import { ArrowRight, ArrowUpRight, CarFront, Check, Clock3, ConciergeBell, Mail, MapPin, Phone, Wifi } from 'lucide-react'
import { bookingPath, path, priceLabel } from '../content'
import type { Content, Hotel, Offer, Room, Service } from '../content'
import { BookingForm, BookingNote, ContactForm } from '../components/Forms'
import { PageIntro, Photo, RoomCard, RoomFacts, StayCta, TextLink } from '../components/Shared'

export function Rooms({ rooms }: { rooms: Room[] }) {
  return (
    <>
      <PageIntro title="Habitaciones y suites" description="Tres formas de quedarse en la costa. Elige entre el jardín, una terraza con vista al mar o nuestra suite más amplia." />
      <section className="wrap room-list" aria-label="Catálogo de habitaciones">
        <div className="room-grid">{rooms.map((room) => <RoomCard key={room.id} room={room} heading="h2" showAmenities />)}</div>
      </section>
      <StayCta />
    </>
  )
}

export function RoomDetail({ room, rooms }: { room: Room; rooms: Room[] }) {
  const others = rooms.filter((item) => item.id !== room.id)
  return (
    <>
      <article className="wrap room-detail">
        <TextLink href={path('habitaciones/')} back>Habitaciones y suites</TextLink>
        <div className="room-detail-grid">
          <div className="detail-photo photo-frame"><Photo image={room.image} alt={room.imageAlt} eager /></div>
          <div className="detail-content">
            <h1>{room.name}</h1>
            <p className="detail-category">{room.category}</p>
            <p className="detail-description">{room.detail}</p>
            <RoomFacts room={room} />
            <h2>Amenidades</h2>
            <ul className="amenity-list">{room.amenities.map((amenity) =>
              <li key={amenity}><Check size={16} aria-hidden="true" />{amenity}</li>)}</ul>
            <div className="detail-book">
              <p><strong>{priceLabel(room.price)}</strong> por noche</p>
              <a className="button primary" href={bookingPath({ habitacion: room.id })}>Reservar esta habitación <ArrowRight size={18} aria-hidden="true" /></a>
            </div>
          </div>
        </div>
      </article>
      {others.length > 0 && <section className="rooms-feature">
        <div className="wrap">
          <div className="section-heading"><h2>Otras habitaciones</h2></div>
          <div className="room-grid room-grid-small">{others.map((item) => <RoomCard key={item.id} room={item} />)}</div>
        </div>
      </section>}
    </>
  )
}

const serviceIcons = { wifi: Wifi, estacionamiento: CarFront, habitacion: ConciergeBell }

export function Services({ services }: { services: Service[] }) {
  const featured = services.filter((service) => service.image)
  const other = services.filter((service) => !service.image)
  return (
    <>
      <PageIntro title="Servicios y experiencias" description="Una mañana en el agua, una mesa al aire libre y tardes para recorrer el Pacífico." />
      <div className="wrap services-list">
        {featured.map((service, index) => (
          <section className={'results-spread service-spread' + (index % 2 ? ' reverse' : '')} key={service.id}>
            <div className="spread-photo photo-frame"><Photo image={service.image!} alt={service.imageAlt ?? ''} eager={index === 0} /></div>
            <div className="spread-content"><h2>{service.name}</h2><p>{service.description}</p>{service.detail && <p>{service.detail}</p>}</div>
          </section>
        ))}
        {other.length > 0 && <section className="service-basics">
          <h2>Durante tu estancia</h2>
          <ul>
            {other.map((service) => {
              const Icon = serviceIcons[service.id as keyof typeof serviceIcons] ?? Check
              return <li key={service.id}><Icon size={24} aria-hidden="true" /><div><h3>{service.name}</h3><p>{service.description}</p></div></li>
            })}
          </ul>
        </section>}
      </div>
      <StayCta />
    </>
  )
}

export function Promotions({ offers }: { offers: Offer[] }) {
  return (
    <>
      <PageIntro title="Escapadas y promociones" description="Paquetes para quedarte un poco más y disfrutar la costa a tu manera." />
      <div className="wrap offers-list">
        {offers.length === 0 && <p>Por el momento puedes explorar nuestras habitaciones y sus tarifas por noche.</p>}
        {offers.map((offer, index) => (
          <article id={offer.id} key={offer.id} className="results-spread promotion-spread">
            <div className="spread-photo photo-frame"><Photo image={offer.image} alt={offer.imageAlt} eager={index === 0} /></div>
            <div className="spread-content">
              <h2>{offer.name}</h2>
              <p className="offer-tag">{offer.tag}</p>
              <p>{offer.description}</p>
              <h3>Condiciones</h3>
              <ul className="condition-list">{offer.conditions.map((condition) => <li key={condition}>{condition}</li>)}</ul>
              <a className="button primary" href={bookingPath({ habitacion: offer.roomId, promocion: offer.id })}>Elegir esta promoción <ArrowRight size={17} aria-hidden="true" /></a>
            </div>
          </article>
        ))}
        {offers.length === 0 && <TextLink href={path('habitaciones/')}>Ver habitaciones</TextLink>}
      </div>
      <StayCta />
    </>
  )
}

export function Booking({ content }: { content: Content }) {
  return (
    <>
      <PageIntro title="Planea tu estancia" description="Elige tus fechas y la habitación donde te gustaría quedarte." />
      <div className="wrap form-layout">
        <BookingForm rooms={content.rooms} offers={content.offers} />
        <BookingNote />
      </div>
    </>
  )
}

export function Contact({ hotel }: { hotel: Hotel }) {
  return (
    <>
      <PageIntro title="Contacto" description="Consulta la ubicación y los horarios del hotel o escríbenos y te responderemos pronto." />
      <div className="wrap form-layout contact-layout">
        <ContactForm />
        <aside className="form-aside contact-info">
          <h2>Recepción</h2>
          <address>
            <p><MapPin size={19} aria-hidden="true" /><span>{hotel.address}</span></p>
            <p><Clock3 size={19} aria-hidden="true" /><span>{hotel.hours}</span></p>
            <p><Mail size={19} aria-hidden="true" /><span>{hotel.email}</span></p>
            <p><Phone size={19} aria-hidden="true" /><span>{hotel.phone}</span></p>
          </address>
          {hotel.socials.length > 0 && <div className="socials">
            <h3>Redes sociales de referencia</h3>
            {hotel.socials.map((social) => <a key={social.name} href={social.url} rel="noreferrer" target="_blank">{social.name} <ArrowUpRight size={16} aria-hidden="true" /><span className="sr-only"> (nueva pestaña)</span></a>)}
          </div>}
          <p className="form-hint">Dirección y datos de contacto ficticios.</p>
        </aside>
      </div>
    </>
  )
}
