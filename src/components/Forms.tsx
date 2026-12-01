import { ArrowRight, CalendarDays, Check, UsersRound } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { bookingPath, path } from '../content'
import type { Offer, Room } from '../content'
import { displayDate, hotelToday, nextDay, validDate } from '../dates'

type Errors = Record<string, string>

function formValues(form: HTMLFormElement) {
  return Object.fromEntries(Array.from(new FormData(form), ([key, value]) => [key, String(value).trim()]))
}

function showErrors(form: HTMLFormElement, errors: Errors) {
  const first = Object.keys(errors)[0]
  if (first) requestAnimationFrame(() => {
    const control = form.elements.namedItem(first)
    if (control instanceof HTMLElement) control.focus()
  })
}

function Field({ name, label, error, optional, children }: {
  name: string; label: string; error?: string; optional?: boolean; children: ReactNode
}) {
  return (
    <div className="field">
      <label htmlFor={name}>{label}{optional && <span> (opcional)</span>}</label>
      {children}
      {error && <p id={name + '-error'} className="field-error" role="alert">{error}</p>}
    </div>
  )
}

function errorProps(name: string, errors: Errors) {
  return {
    'aria-invalid': errors[name] ? true : undefined,
    'aria-describedby': errors[name] ? name + '-error' : undefined,
  }
}

function Success({ title, children, again, onReset }: {
  title: string; children: ReactNode; again: string; onReset: () => void
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { heading.current?.focus() }, [])
  return (
    <div className="form-success">
      <span className="success-icon"><Check size={26} aria-hidden="true" /></span>
      <h2 tabIndex={-1} ref={heading}>{title}</h2>
      {children}
      <button type="button" className="button outline" onClick={onReset}>{again}</button>
    </div>
  )
}

export function QuickBooking({ maxGuests }: { maxGuests: number }) {
  const today = hotelToday()
  const [arrival, setArrival] = useState('')
  return (
    <form className="quick-booking" action={bookingPath()} method="get" aria-label="Planear mi estancia">
      <div className="quick-field">
        <CalendarDays size={19} aria-hidden="true" />
        <div><label htmlFor="quick-arrival">Entrada</label>
          <input id="quick-arrival" type="date" name="entrada" min={today} value={arrival} onChange={(event) => setArrival(event.target.value)} />
        </div>
      </div>
      <div className="quick-field">
        <CalendarDays size={19} aria-hidden="true" />
        <div><label htmlFor="quick-departure">Salida</label>
          <input id="quick-departure" type="date" name="salida" min={nextDay(validDate(arrival) ? arrival : today)} />
        </div>
      </div>
      <div className="quick-field">
        <UsersRound size={19} aria-hidden="true" />
        <div><label htmlFor="quick-guests">Huéspedes</label>
          <select id="quick-guests" name="huespedes" defaultValue={Math.min(maxGuests, 2)}>
            {Array.from({ length: maxGuests }, (_, index) => index + 1).map((count) =>
              <option key={count} value={count}>{count} {count === 1 ? 'huésped' : 'huéspedes'}</option>)}
          </select>
        </div>
      </div>
      <button className="button primary quick-submit" type="submit">Planear mi estancia <ArrowRight size={18} aria-hidden="true" /></button>
    </form>
  )
}

type BookingSummary = { room: string; arrival: string; departure: string; guests: number }

export function BookingForm({ rooms, offers }: { rooms: Room[]; offers: Offer[] }) {
  const query = new URLSearchParams(window.location.search)
  const startingRoom = rooms.find((room) => room.id === query.get('habitacion'))?.id ?? ''
  const [roomId, setRoomId] = useState(startingRoom)
  const offer = offers.find((item) => item.id === query.get('promocion') && item.roomId === roomId)
  const today = hotelToday()
  const rawArrival = query.get('entrada') ?? ''
  const rawDeparture = query.get('salida') ?? ''
  const [arrival, setArrival] = useState(validDate(rawArrival) ? rawArrival : '')
  const [errors, setErrors] = useState<Errors>({})
  const [summary, setSummary] = useState<BookingSummary | null>(null)
  const [isNewRequest, setIsNewRequest] = useState(false)
  const formTitle = useRef<HTMLHeadingElement>(null)
  const maxGuests = Math.max(...rooms.map((room) => room.guests))
  const rawGuests = Number(query.get('huespedes'))
  const initialGuests = Number.isInteger(rawGuests) && rawGuests > 0 && rawGuests <= maxGuests ? rawGuests : 2

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const values = formValues(form)
    const entry = values.entrada ?? ''
    const exit = values.salida ?? ''
    const room = rooms.find((item) => item.id === values.habitacion)
    const guests = Number(values.huespedes)
    const nextErrors: Errors = {}
    if (!validDate(entry) || entry < hotelToday()) nextErrors.entrada = 'Elige una fecha de entrada a partir de hoy.'
    if (!validDate(exit) || exit <= entry) nextErrors.salida = 'Elige una fecha de salida posterior a la entrada.'
    if (!Number.isInteger(guests) || guests < 1 || guests > maxGuests) nextErrors.huespedes = 'Indica cuántas personas se alojarán.'
    if (!room) nextErrors.habitacion = 'Selecciona una habitación.'
    else if (guests > room.guests) nextErrors.habitacion = 'Esta habitación admite hasta ' + room.guests + ' huéspedes. Elige otra o ajusta el número.'
    if (!values.nombre) nextErrors.nombre = 'Escribe tu nombre completo.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.correo ?? '')) nextErrors.correo = 'Escribe un correo válido, como nombre@ejemplo.com.'
    const phone = values.telefono ?? ''
    if (!/^\+?[\d ().-]+$/.test(phone) || phone.replace(/\D/g, '').length < 7 || phone.replace(/\D/g, '').length > 15) {
      nextErrors.telefono = 'Escribe un teléfono de 7 a 15 dígitos. Puedes incluir el código de país.'
    }

    setErrors(nextErrors)
    if (!room || Object.keys(nextErrors).length) {
      showErrors(form, nextErrors)
      return
    }

    form.reset()
    setSummary({ room: room.name, arrival: entry, departure: exit, guests })
  }

  function startAgain() {
    setSummary(null)
    setArrival('')
    setRoomId('')
    setIsNewRequest(true)
    requestAnimationFrame(() => formTitle.current?.focus())
  }

  if (summary) return (
    <Success title="Simulación completada" again="Crear otra solicitud" onReset={startAgain}>
      <p>{summary.room} · {summary.guests} {summary.guests === 1 ? 'huésped' : 'huéspedes'}</p>
      <p>Del {displayDate(summary.arrival)} al {displayDate(summary.departure)}.</p>
      <p className="form-hint">Esta confirmación es una demostración. No se realizó una reserva.</p>
    </Success>
  )

  return (
    <form className="hotel-form" noValidate onSubmit={submit}>
      <h2 tabIndex={-1} ref={formTitle}>Datos de tu estancia</h2>
      <p className="form-hint">Los campos son obligatorios salvo donde se indique.</p>
      {offer && <p className="offer-selection">Promoción seleccionada · <strong>{offer.name}</strong></p>}
      <div className="form-grid">
        <Field name="entrada" label="Entrada" error={errors.entrada}>
          <input id="entrada" name="entrada" type="date" min={today} value={arrival} required {...errorProps('entrada', errors)} onChange={(event) => setArrival(event.target.value)} />
        </Field>
        <Field name="salida" label="Salida" error={errors.salida}>
          <input id="salida" name="salida" type="date" min={nextDay(validDate(arrival) ? arrival : today)} defaultValue={!isNewRequest && validDate(rawDeparture) ? rawDeparture : ''} required {...errorProps('salida', errors)} />
        </Field>
        <Field name="huespedes" label="Huéspedes" error={errors.huespedes}>
          <select id="huespedes" name="huespedes" defaultValue={Math.min(isNewRequest ? 2 : initialGuests, maxGuests)} required {...errorProps('huespedes', errors)}>
            {Array.from({ length: maxGuests }, (_, index) => index + 1).map((count) =>
              <option key={count} value={count}>{count} {count === 1 ? 'huésped' : 'huéspedes'}</option>)}
          </select>
        </Field>
        <Field name="habitacion" label="Habitación" error={errors.habitacion}>
          <select id="habitacion" name="habitacion" value={roomId} onChange={(event) => setRoomId(event.target.value)} required {...errorProps('habitacion', errors)}>
            <option value="">Selecciona una habitación</option>
            {rooms.map((room) => <option key={room.id} value={room.id}>{room.name}</option>)}
          </select>
        </Field>
        <Field name="nombre" label="Nombre completo" error={errors.nombre}>
          <input id="nombre" name="nombre" autoComplete="name" maxLength={120} required {...errorProps('nombre', errors)} />
        </Field>
        <Field name="correo" label="Correo electrónico" error={errors.correo}>
          <input id="correo" name="correo" type="email" autoComplete="email" maxLength={254} required {...errorProps('correo', errors)} />
        </Field>
        <Field name="telefono" label="Teléfono" error={errors.telefono}>
          <input id="telefono" name="telefono" type="tel" autoComplete="tel" maxLength={30} required {...errorProps('telefono', errors)} />
        </Field>
        <div className="full-row">
          <Field name="solicitudes" label="Solicitudes adicionales" optional>
            <textarea id="solicitudes" name="solicitudes" rows={4} maxLength={1000} />
          </Field>
        </div>
      </div>
      <button className="button primary form-submit" type="submit">Simular reserva <ArrowRight size={18} aria-hidden="true" /></button>
    </form>
  )
}

export function ContactForm() {
  const [sent, setSent] = useState(false)
  const [errors, setErrors] = useState<Errors>({})
  const formTitle = useRef<HTMLHeadingElement>(null)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const values = formValues(form)
    const nextErrors: Errors = {}
    if (!values.nombre) nextErrors.nombre = 'Escribe tu nombre.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.correo ?? '')) nextErrors.correo = 'Escribe un correo válido, como nombre@ejemplo.com.'
    if (!values.mensaje) nextErrors.mensaje = 'Escribe el mensaje que quieres consultar.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) {
      showErrors(form, nextErrors)
      return
    }
    form.reset()
    setSent(true)
  }

  if (sent) return (
    <Success title="Envío simulado" again="Escribir otro mensaje" onReset={() => {
      setSent(false)
      requestAnimationFrame(() => formTitle.current?.focus())
    }}>
      <p>El formulario se completó correctamente. El mensaje no se envió.</p>
    </Success>
  )

  return (
    <form className="hotel-form" noValidate onSubmit={submit}>
      <h2 tabIndex={-1} ref={formTitle}>Escríbenos</h2>
      <p className="form-hint">Formulario de demostración. Todos los campos son obligatorios.</p>
      <div className="form-grid">
        <Field name="nombre" label="Nombre completo" error={errors.nombre}>
          <input id="nombre" name="nombre" autoComplete="name" maxLength={120} required {...errorProps('nombre', errors)} />
        </Field>
        <Field name="correo" label="Correo electrónico" error={errors.correo}>
          <input id="correo" name="correo" type="email" autoComplete="email" maxLength={254} required {...errorProps('correo', errors)} />
        </Field>
        <div className="full-row">
          <Field name="mensaje" label="Mensaje" error={errors.mensaje}>
            <textarea id="mensaje" name="mensaje" rows={5} maxLength={1000} required {...errorProps('mensaje', errors)} />
          </Field>
        </div>
      </div>
      <button className="button primary form-submit" type="submit">Simular envío <ArrowRight size={18} aria-hidden="true" /></button>
    </form>
  )
}

export function BookingNote() {
  return (
    <aside className="form-aside">
      <h2>Antes de reservar</h2>
      <p>Esta reserva es una demostración. Los datos del formulario se usan solo durante la sesión y no se envían, guardan ni cobran.</p>
      <a className="text-link" href={path('habitaciones/')}>Explorar habitaciones <ArrowRight size={16} aria-hidden="true" /></a>
    </aside>
  )
}
