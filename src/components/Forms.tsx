import { ArrowRight, CalendarDays, Check, UsersRound } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { ApiError, checkAvailability, createReservation, sendContact } from '../api'
import type { Availability, Reservation } from '../api'
import { bookingPath, path, priceLabel } from '../content'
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

function FormError({ message }: { message: string }) {
  return message ? <p className="form-error" role="alert">{message}</p> : null
}

function requestErrors(error: unknown) {
  if (error instanceof ApiError) return { message: error.message, fields: error.fields }
  return { message: 'Ocurrió un error. Inténtalo de nuevo.', fields: {} }
}

function guestLabel(count: number) {
  return count + ' ' + (count === 1 ? 'huésped' : 'huéspedes')
}

export function BookingForm({ rooms, offers }: { rooms: Room[]; offers: Offer[] }) {
  const query = new URLSearchParams(window.location.search)
  const today = hotelToday()
  const maxGuests = Math.max(...rooms.map((room) => room.guests))
  const rawArrival = query.get('entrada') ?? ''
  const rawDeparture = query.get('salida') ?? ''
  const rawGuests = Number(query.get('huespedes'))
  const [roomId, setRoomId] = useState(rooms.find((room) => room.id === query.get('habitacion'))?.id ?? '')
  const [arrival, setArrival] = useState(validDate(rawArrival) ? rawArrival : '')
  const [departure, setDeparture] = useState(validDate(rawDeparture) ? rawDeparture : '')
  const [guests, setGuests] = useState(Number.isInteger(rawGuests) && rawGuests > 0 && rawGuests <= maxGuests ? rawGuests : Math.min(2, maxGuests))
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState('')
  const [sending, setSending] = useState(false)
  const [reservation, setReservation] = useState<Reservation | null>(null)
  const [availability, setAvailability] = useState<Availability | null>(null)
  const formTitle = useRef<HTMLHeadingElement>(null)
  const offer = offers.find((item) => item.id === query.get('promocion') && item.roomId === roomId)
  const validStay = validDate(arrival) && validDate(departure) && arrival >= today && departure > arrival

  useEffect(() => {
    setAvailability(null)
    if (!validStay) return
    const controller = new AbortController()
    checkAvailability(arrival, departure, guests, controller.signal)
      .then(setAvailability)
      .catch(() => { /* Sin disponibilidad previa: la API valida al enviar. */ })
    return () => controller.abort()
  }, [arrival, departure, guests, validStay])

  const free = availability ? new Map(availability.habitaciones.map((item) => [item.id, item])) : null
  const selectedQuote = free?.get(roomId)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (sending) return
    const form = event.currentTarget
    const values = formValues(form)
    const room = rooms.find((item) => item.id === values.habitacion)
    const nextErrors: Errors = {}
    if (!validDate(arrival) || arrival < today) nextErrors.entrada = 'Elige una fecha de entrada a partir de hoy.'
    if (!validDate(departure) || departure <= arrival) nextErrors.salida = 'Elige una fecha de salida posterior a la entrada.'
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
    setFormError('')
    if (!room || Object.keys(nextErrors).length) {
      showErrors(form, nextErrors)
      return
    }

    setSending(true)
    try {
      const result = await createReservation({
        habitacion: room.id, entrada: arrival, salida: departure, huespedes: guests,
        nombre: values.nombre ?? '', correo: values.correo ?? '', telefono: phone,
        solicitudes: values.solicitudes ?? '', ...(offer ? { oferta: offer.id } : {}),
      })
      form.reset()
      setReservation(result)
    } catch (error) {
      const { message, fields } = requestErrors(error)
      setErrors(fields)
      setFormError(message)
      showErrors(form, fields)
    } finally {
      setSending(false)
    }
  }

  function startAgain() {
    setReservation(null)
    setArrival('')
    setDeparture('')
    setRoomId('')
    setGuests(Math.min(2, maxGuests))
    requestAnimationFrame(() => formTitle.current?.focus())
  }

  if (reservation) return (
    <Success title="Reserva confirmada" again="Hacer otra reserva" onReset={startAgain}>
      <p className="booking-code">Código <strong>{reservation.codigo}</strong></p>
      <p>{reservation.habitacionNombre} · {guestLabel(reservation.huespedes)}</p>
      <p>Del {displayDate(reservation.entrada)} al {displayDate(reservation.salida)} · {reservation.noches} {reservation.noches === 1 ? 'noche' : 'noches'}.</p>
      <dl className="booking-total">
        {reservation.descuento > 0 && <>
          <div><dt>Subtotal</dt><dd>{priceLabel(reservation.subtotal)}</dd></div>
          <div><dt>Descuento</dt><dd>−{priceLabel(reservation.descuento)}</dd></div>
        </>}
        <div><dt>Total</dt><dd>{priceLabel(reservation.total)}</dd></div>
      </dl>
      <p className="form-hint">Guarda tu código. Para consultar o cancelar la reserva te pediremos también tu correo, {reservation.correo}.</p>
    </Success>
  )

  return (
    <form className="hotel-form" noValidate onSubmit={submit} aria-busy={sending}>
      <h2 tabIndex={-1} ref={formTitle}>Datos de tu estancia</h2>
      <p className="form-hint">Los campos son obligatorios salvo donde se indique.</p>
      {offer && <p className="offer-selection">Promoción seleccionada · <strong>{offer.name}</strong></p>}
      <FormError message={formError} />
      <div className="form-grid">
        <Field name="entrada" label="Entrada" error={errors.entrada}>
          <input id="entrada" name="entrada" type="date" min={today} value={arrival} required {...errorProps('entrada', errors)} onChange={(event) => setArrival(event.target.value)} />
        </Field>
        <Field name="salida" label="Salida" error={errors.salida}>
          <input id="salida" name="salida" type="date" min={nextDay(validDate(arrival) ? arrival : today)} value={departure} required {...errorProps('salida', errors)} onChange={(event) => setDeparture(event.target.value)} />
        </Field>
        <Field name="huespedes" label="Huéspedes" error={errors.huespedes}>
          <select id="huespedes" name="huespedes" value={guests} required {...errorProps('huespedes', errors)} onChange={(event) => setGuests(Number(event.target.value))}>
            {Array.from({ length: maxGuests }, (_, index) => index + 1).map((count) =>
              <option key={count} value={count}>{guestLabel(count)}</option>)}
          </select>
        </Field>
        <Field name="habitacion" label="Habitación" error={errors.habitacion}>
          <select id="habitacion" name="habitacion" value={roomId} onChange={(event) => setRoomId(event.target.value)} required {...errorProps('habitacion', errors)}>
            <option value="">Selecciona una habitación</option>
            {rooms.map((room) => <option key={room.id} value={room.id}>{room.name}{free && !free.has(room.id) ? ' · no disponible' : ''}</option>)}
          </select>
        </Field>
        {free && roomId && <p className="full-row stay-quote" aria-live="polite">
          {selectedQuote
            ? <>{selectedQuote.noches} {selectedQuote.noches === 1 ? 'noche' : 'noches'} · <strong>{priceLabel(selectedQuote.total)}</strong>{offer && ' antes del descuento de la promoción'}</>
            : 'Esta habitación no está disponible para esas fechas y huéspedes.'}
        </p>}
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
          <Field name="solicitudes" label="Solicitudes adicionales" optional error={errors.solicitudes}>
            <textarea id="solicitudes" name="solicitudes" rows={4} maxLength={1000} {...errorProps('solicitudes', errors)} />
          </Field>
        </div>
      </div>
      <button className="button primary form-submit" type="submit" disabled={sending}>
        {sending ? 'Enviando reserva…' : 'Confirmar reserva'} <ArrowRight size={18} aria-hidden="true" />
      </button>
    </form>
  )
}

export function ContactForm() {
  const [reply, setReply] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState('')
  const [sending, setSending] = useState(false)
  const formTitle = useRef<HTMLHeadingElement>(null)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (sending) return
    const form = event.currentTarget
    const values = formValues(form)
    const nextErrors: Errors = {}
    if (!values.nombre) nextErrors.nombre = 'Escribe tu nombre.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.correo ?? '')) nextErrors.correo = 'Escribe un correo válido, como nombre@ejemplo.com.'
    if (!values.mensaje) nextErrors.mensaje = 'Escribe el mensaje que quieres consultar.'
    setErrors(nextErrors)
    setFormError('')
    if (Object.keys(nextErrors).length) {
      showErrors(form, nextErrors)
      return
    }
    setSending(true)
    try {
      const result = await sendContact({ nombre: values.nombre ?? '', correo: values.correo ?? '', mensaje: values.mensaje ?? '' })
      form.reset()
      setReply(result.mensaje || '¡Gracias! Te responderemos pronto.')
    } catch (error) {
      const { message, fields } = requestErrors(error)
      setErrors(fields)
      setFormError(message)
      showErrors(form, fields)
    } finally {
      setSending(false)
    }
  }

  if (reply) return (
    <Success title="Mensaje enviado" again="Escribir otro mensaje" onReset={() => {
      setReply('')
      requestAnimationFrame(() => formTitle.current?.focus())
    }}>
      <p>{reply}</p>
    </Success>
  )

  return (
    <form className="hotel-form" noValidate onSubmit={submit} aria-busy={sending}>
      <h2 tabIndex={-1} ref={formTitle}>Escríbenos</h2>
      <p className="form-hint">Todos los campos son obligatorios.</p>
      <FormError message={formError} />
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
      <button className="button primary form-submit" type="submit" disabled={sending}>
        {sending ? 'Enviando…' : 'Enviar mensaje'} <ArrowRight size={18} aria-hidden="true" />
      </button>
    </form>
  )
}

export function BookingNote() {
  return (
    <aside className="form-aside">
      <h2>Antes de reservar</h2>
      <p>Al enviar el formulario revisamos la disponibilidad y confirmamos tu reserva al momento, con un código para consultarla. No se solicita ningún pago en línea.</p>
      <a className="text-link" href={path('habitaciones/')}>Explorar habitaciones <ArrowRight size={16} aria-hidden="true" /></a>
    </aside>
  )
}
