// Cliente de la API del hotel (~/Documents/hotel-api, Go + Gin).
// La dirección se define con VITE_API_URL al compilar; en desarrollo usa la API local.

export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8080').replace(/\/+$/, '')

export class ApiError extends Error {
  status: number
  fields: Record<string, string>

  constructor(message: string, status: number, fields: Record<string, string> = {}) {
    super(message)
    this.status = status
    this.fields = fields
  }
}

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export async function apiRequest<T>(route: string, init: RequestInit = {}): Promise<T> {
  let response: Response
  try {
    response = await fetch(API_URL + route, {
      ...init,
      headers: { Accept: 'application/json', ...(init.body ? { 'Content-Type': 'application/json' } : {}), ...init.headers },
    })
  } catch {
    throw new ApiError('No pudimos conectar con el hotel. Revisa tu conexión e inténtalo de nuevo.', 0)
  }
  const body: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    const data = (typeof body === 'object' && body !== null ? body : {}) as { error?: unknown; campos?: unknown }
    const fields: Record<string, string> = {}
    if (typeof data.campos === 'object' && data.campos !== null) {
      for (const [key, value] of Object.entries(data.campos)) if (typeof value === 'string') fields[key] = value
    }
    const message = typeof data.error === 'string' && data.error ? capitalize(data.error) : 'Ocurrió un error. Inténtalo de nuevo.'
    throw new ApiError(message.endsWith('.') ? message : message + '.', response.status, fields)
  }
  return body as T
}

export type Quote = { noches: number; subtotal: number; descuento: number; total: number }

export type Reservation = Quote & {
  codigo: string
  habitacion: string
  habitacionNombre: string
  oferta?: string
  entrada: string
  salida: string
  huespedes: number
  nombre: string
  correo: string
  estado: string
}

export type ReservationRequest = {
  habitacion: string
  entrada: string
  salida: string
  huespedes: number
  nombre: string
  correo: string
  telefono: string
  solicitudes: string
  oferta?: string
}

export type Availability = {
  noches: number
  huespedes: number
  habitaciones: ({ id: string } & Quote)[]
}

export function createReservation(data: ReservationRequest) {
  return apiRequest<Reservation>('/api/reservas', { method: 'POST', body: JSON.stringify(data) })
}

export function checkAvailability(entrada: string, salida: string, huespedes: number, signal?: AbortSignal) {
  const query = new URLSearchParams({ entrada, salida, huespedes: String(huespedes) })
  return apiRequest<Availability>('/api/disponibilidad?' + query, { signal })
}

export function sendContact(data: { nombre: string; correo: string; mensaje: string }) {
  return apiRequest<{ ok: boolean; mensaje: string }>('/api/contacto', { method: 'POST', body: JSON.stringify(data) })
}
