import { ArrowLeft, ArrowRight, BedDouble, MoveDiagonal, UsersRound } from 'lucide-react'
import type { ReactNode } from 'react'
import { bookingPath, media, path, priceLabel, roomPath } from '../content'
import type { Room } from '../content'

export function TextLink({ href, children, back = false }: { href: string; children: ReactNode; back?: boolean }) {
  return <a className="text-link" href={href}>{back && <ArrowLeft size={16} aria-hidden="true" />}{children}{!back && <ArrowRight size={16} aria-hidden="true" />}</a>
}

export function Photo({ image, alt, className = '', eager = false }: { image: string; alt: string; className?: string; eager?: boolean }) {
  return <img className={className} src={media(image)} alt={alt} width="506" height="506" loading={eager ? 'eager' : 'lazy'} decoding="async" />
}

export function PageIntro({ title, description }: { title: string; description: string }) {
  return <section className="wrap page-intro"><h1>{title}</h1><p>{description}</p></section>
}

export function RoomFacts({ room }: { room: Room }) {
  return (
    <ul className="room-facts" aria-label="Características de la habitación">
      <li><UsersRound size={17} aria-hidden="true" /> {room.guests} huéspedes</li>
      <li><BedDouble size={17} aria-hidden="true" /> {room.bed}</li>
      <li><MoveDiagonal size={16} aria-hidden="true" /> {room.area} m²</li>
    </ul>
  )
}

export function RoomCard({ room, heading: Heading = 'h3', showAmenities = false }: {
  room: Room; heading?: 'h2' | 'h3'; showAmenities?: boolean
}) {
  return (
    <article className="room-card">
      <a href={roomPath(room.id)} className="room-photo photo-frame" tabIndex={-1} aria-hidden="true">
        <Photo image={room.image} alt="" />
      </a>
      <div className="room-heading">
        <div><Heading><a href={roomPath(room.id)}>{room.name}</a></Heading><p className="room-category">{room.category}</p></div>
        <p className="nightly-price"><strong>{priceLabel(room.price)}</strong><span>por noche</span></p>
      </div>
      <p className="room-description">{room.description}</p>
      <RoomFacts room={room} />
      {showAmenities && <ul className="room-perks" aria-label="Amenidades destacadas">
        {room.amenities.slice(0, 3).map((amenity) => <li key={amenity}>{amenity}</li>)}
      </ul>}
      <div className="room-actions">
        <TextLink href={roomPath(room.id)}>Ver habitación<span className="sr-only"> {room.name}</span></TextLink>
        <a className="button outline compact" href={bookingPath({ habitacion: room.id })}>Reservar<span className="sr-only"> {room.name}</span></a>
      </div>
    </article>
  )
}

export function StayCta() {
  return (
    <section className="stay-cta">
      <div className="wrap stay-cta-inner">
        <h2>Nos vemos en la costa.</h2>
        <a className="button light" href={path('reservaciones/')}>Planear mi estancia <ArrowRight size={18} aria-hidden="true" /></a>
      </div>
    </section>
  )
}
