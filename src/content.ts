import { API_URL } from './api'

export type Room = {
  id: string
  name: string
  category: string
  description: string
  detail: string
  guests: number
  price: number
  area: number
  bed: string
  image: string
  imageAlt: string
  amenities: string[]
}

export type Service = {
  id: string
  name: string
  description: string
  detail?: string
  image?: string
  imageAlt?: string
}

export type Offer = {
  id: string
  name: string
  tag: string
  description: string
  conditions: string[]
  roomId: string
  image: string
  imageAlt: string
}

export type Hotel = {
  name: string
  location: string
  address: string
  hours: string
  email: string
  phone: string
  socials: { name: string; url: string }[]
}

export type Content = { hotel: Hotel; rooms: Room[]; services: Service[]; offers: Offer[] }

export function path(relative = '') {
  return import.meta.env.BASE_URL + relative
}

export function media(filename: string) {
  return path('media/' + encodeURIComponent(filename))
}

export function roomPath(id: string) {
  return path('habitaciones/' + encodeURIComponent(id) + '/')
}

export function bookingPath(params: Record<string, string> = {}) {
  const query = new URLSearchParams(params).toString()
  return path('reservaciones/') + (query ? '?' + query : '')
}

const dollars = new Intl.NumberFormat('es-NI', {
  style: 'currency',
  currency: 'USD',
  currencyDisplay: 'code',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

export function priceLabel(price: number) {
  return dollars.format(price)
}

type RecordValue = Record<string, unknown>

function record(value: unknown): value is RecordValue {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function textFields(value: RecordValue, fields: string[]) {
  return fields.every((field) => typeof value[field] === 'string' && value[field].trim() !== '')
}

function stringList(value: unknown) {
  return Array.isArray(value) && value.length > 0 && value.every((item) => typeof item === 'string')
}

function validRoom(value: unknown) {
  return record(value) &&
    textFields(value, ['id', 'name', 'category', 'description', 'detail', 'bed', 'image', 'imageAlt']) &&
    typeof value.guests === 'number' && Number.isInteger(value.guests) && value.guests > 0 &&
    typeof value.price === 'number' && Number.isFinite(value.price) && value.price > 0 &&
    typeof value.area === 'number' && Number.isFinite(value.area) && value.area > 0 &&
    stringList(value.amenities)
}

function validService(value: unknown) {
  return record(value) && textFields(value, ['id', 'name', 'description']) &&
    (value.detail === undefined || typeof value.detail === 'string') &&
    (value.image === undefined || textFields(value, ['image', 'imageAlt']))
}

function validOffer(value: unknown) {
  return record(value) &&
    textFields(value, ['id', 'name', 'tag', 'description', 'roomId', 'image', 'imageAlt']) &&
    stringList(value.conditions)
}

function validHotel(value: unknown) {
  return record(value) && textFields(value, ['name', 'location', 'address', 'hours', 'email', 'phone']) &&
    Array.isArray(value.socials) && value.socials.every((social: unknown) =>
      record(social) && textFields(social, ['name', 'url']) &&
      typeof social.url === 'string' && social.url.startsWith('https://'))
}

function isContent(value: unknown): value is Content {
  return record(value) && validHotel(value.hotel) &&
    Array.isArray(value.rooms) && value.rooms.length > 0 && value.rooms.every(validRoom) &&
    Array.isArray(value.services) && value.services.every(validService) &&
    Array.isArray(value.offers) && value.offers.every(validOffer)
}

async function fetchContent(url: string, init?: RequestInit): Promise<Content> {
  const response = await fetch(url, init)
  if (!response.ok) throw new Error('Error al cargar el contenido')
  const value: unknown = await response.json()
  if (!isContent(value)) throw new Error('El contenido del hotel no es válido')
  return value
}

// El contenido viene de la API; si no responde, se usa la copia estática del sitio.
export async function loadContent(): Promise<Content> {
  try {
    return await fetchContent(API_URL + '/api/contenido', { signal: AbortSignal.timeout(5000) })
  } catch {
    return fetchContent(path('contenido.json'), { cache: 'no-cache' })
  }
}
