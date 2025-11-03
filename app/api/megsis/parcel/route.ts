import { NextResponse } from 'next/server'

type ParcelSearchRequest = {
  city?: string
  district?: string
  neighborhood?: string
  block?: string
  parcel?: string
}

type Geometry = {
  type: string
  coordinates: unknown
} | null

type Feature = {
  id?: string | number
  geometry: Geometry
  properties?: Record<string, unknown> | null
}

type FeatureCollection = {
  type: 'FeatureCollection'
  features: Feature[]
  bbox?: [number, number, number, number]
}

type BoundingBox = [number, number, number, number]

const DEFAULT_WFS_URL =
  process.env.MEGSIS_WFS_URL ?? 'https://cbsservis.tkgm.gov.tr/tkgm.ows/wfs'
const DEFAULT_WMS_URL =
  process.env.MEGSIS_WMS_URL ?? 'https://cbsservis.tkgm.gov.tr/tkgm.ows/wms'
const DEFAULT_WFS_TYPENAME = process.env.MEGSIS_WFS_TYPENAME ?? 'TKGM:parseller'
const DEFAULT_WMS_LAYER = process.env.MEGSIS_WMS_LAYER ?? 'TKGM:parseller'
const DEFAULT_WFS_VERSION = process.env.MEGSIS_WFS_VERSION ?? '1.0.0'
const DEFAULT_SRS = process.env.MEGSIS_SRS ?? 'EPSG:4326'
const WMS_FORMAT = process.env.MEGSIS_WMS_FORMAT ?? 'image/png'

const CQL_FIELDS = {
  city: process.env.MEGSIS_CQL_FIELD_CITY ?? 'tapuilad',
  district: process.env.MEGSIS_CQL_FIELD_DISTRICT ?? 'tapuilcead',
  neighborhood: process.env.MEGSIS_CQL_FIELD_NEIGHBORHOOD ?? 'tapumahallead',
  block: process.env.MEGSIS_CQL_FIELD_BLOCK ?? 'ada',
  parcel: process.env.MEGSIS_CQL_FIELD_PARCEL ?? 'parsel',
} as const

const REQUIRED_FIELDS: Array<keyof ParcelSearchRequest> = [
  'city',
  'district',
  'neighborhood',
  'block',
  'parcel',
]

const MEGSIS_USERNAME = process.env.MEGSIS_USERNAME
const MEGSIS_PASSWORD = process.env.MEGSIS_PASSWORD

export async function POST(request: Request) {
  let payload: ParcelSearchRequest

  try {
    payload = (await request.json()) as ParcelSearchRequest
  } catch {
    return NextResponse.json({ error: 'Geçersiz istek gövdesi. JSON bekleniyor.' }, { status: 400 })
  }

  const missingFields = REQUIRED_FIELDS.filter((field) => !isValidText(payload[field]))
  if (missingFields.length > 0) {
    return NextResponse.json(
      { error: `Lütfen zorunlu alanları doldurun: ${missingFields.join(', ')}` },
      { status: 400 }
    )
  }

  const cqlFilter = buildCqlFilter(payload)

  if (!cqlFilter) {
    return NextResponse.json(
      { error: 'Gönderilen kriterler ile CQL filtresi oluşturulamadı.' },
      { status: 400 }
    )
  }

  const wfsUrl = buildWfsUrl(cqlFilter)
  const authHeaders = buildAuthHeaders()

  let featureCollection: FeatureCollection | null = null

  try {
    const response = await fetch(wfsUrl.toString(), {
      headers: {
        Accept: 'application/json',
        ...authHeaders,
      },
      cache: 'no-store',
    })

    if (!response.ok) {
      const body = await safeReadText(response)
      return NextResponse.json(
        {
          error: `WFS isteği başarısız oldu (HTTP ${response.status}). ${
            body ? `Servis yanıtı: ${body}` : ''
          }`.trim(),
        },
        { status: 502 }
      )
    }

    const data = (await response.json()) as FeatureCollection | Record<string, unknown>
    if (data && typeof data === 'object' && 'features' in data) {
      featureCollection = data as FeatureCollection
    } else {
      return NextResponse.json(
        { error: 'WFS cevabı beklenen formatta değil.' },
        { status: 502 }
      )
    }
  } catch (error) {
    return NextResponse.json(
      { error: buildNetworkErrorMessage(error) },
      { status: 502 }
    )
  }

  const features = Array.isArray(featureCollection?.features)
    ? (featureCollection?.features ?? [])
    : []

  if (features.length === 0) {
    return NextResponse.json({
      features: [],
      cqlFilter,
      provider: buildProviderMeta(),
      message: 'Filtrelenen kriterlerle eşleşen parsel bulunamadı.',
    })
  }

  const geometryBbox =
    computeBoundingBox(features) ?? featureCollection?.bbox ?? null
  const paddedBbox = geometryBbox ? padBoundingBox(geometryBbox) : null

  const mapResult = await buildMapPreview(paddedBbox, cqlFilter, authHeaders)

  return NextResponse.json({
    features,
    cqlFilter,
    provider: buildProviderMeta(),
    ...mapResult,
  })
}

function isValidText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function normalize(value: string | undefined): string | undefined {
  return value?.trim().toLocaleUpperCase('tr-TR')
}

function escapeCql(value: string): string {
  return value.replace(/'/g, "''")
}

function buildCqlFilter(payload: ParcelSearchRequest): string | null {
  const clauses: string[] = []

  const city = normalize(payload.city)
  if (city) {
    clauses.push(`${CQL_FIELDS.city} ILIKE '${escapeCql(city)}'`)
  }

  const district = normalize(payload.district)
  if (district) {
    clauses.push(`${CQL_FIELDS.district} ILIKE '${escapeCql(district)}'`)
  }

  const neighborhood = normalize(payload.neighborhood)
  if (neighborhood) {
    clauses.push(`${CQL_FIELDS.neighborhood} ILIKE '${escapeCql(neighborhood)}'`)
  }

  const block = normalize(payload.block)
  if (block) {
    clauses.push(`${CQL_FIELDS.block} = '${escapeCql(block)}'`)
  }

  const parcel = normalize(payload.parcel)
  if (parcel) {
    clauses.push(`${CQL_FIELDS.parcel} = '${escapeCql(parcel)}'`)
  }

  if (clauses.length === 0) {
    return null
  }

  return clauses.join(' AND ')
}

function buildWfsUrl(cqlFilter: string): URL {
  const url = createUrl(DEFAULT_WFS_URL)

  url.searchParams.set('service', 'WFS')
  url.searchParams.set('version', DEFAULT_WFS_VERSION)
  url.searchParams.set('request', 'GetFeature')
  url.searchParams.set(
    DEFAULT_WFS_VERSION.startsWith('2') ? 'typenames' : 'typeName',
    DEFAULT_WFS_TYPENAME
  )
  url.searchParams.set('srsName', DEFAULT_SRS)
  url.searchParams.set('outputFormat', 'application/json')
  url.searchParams.set('CQL_FILTER', cqlFilter)
  url.searchParams.set('maxFeatures', '20')

  return url
}

function buildWmsUrl(bbox: BoundingBox, cqlFilter: string): URL {
  const url = createUrl(DEFAULT_WMS_URL)

  url.searchParams.set('service', 'WMS')
  url.searchParams.set('version', '1.1.1')
  url.searchParams.set('request', 'GetMap')
  url.searchParams.set('layers', DEFAULT_WMS_LAYER)
  url.searchParams.set('styles', '')
  url.searchParams.set('format', WMS_FORMAT)
  url.searchParams.set('transparent', 'true')
  url.searchParams.set('srs', DEFAULT_SRS)
  url.searchParams.set('bbox', bbox.join(','))
  url.searchParams.set('width', '512')
  url.searchParams.set('height', '512')
  url.searchParams.set('CQL_FILTER', cqlFilter)

  return url
}

async function buildMapPreview(
  bbox: BoundingBox | null,
  cqlFilter: string,
  authHeaders: Record<string, string> | undefined
) {
  if (!bbox) {
    return { mapImageDataUrl: undefined, mapGetMapUrl: undefined }
  }

  const wmsUrl = buildWmsUrl(bbox, cqlFilter)

  if (authHeaders && Object.keys(authHeaders).length > 0) {
    try {
      const response = await fetch(wmsUrl.toString(), {
        headers: authHeaders,
        cache: 'no-store',
      })

      if (!response.ok) {
        const body = await safeReadText(response)
        return {
          mapImageDataUrl: undefined,
          mapGetMapUrl: undefined,
          message: `WMS önizlemesi alınamadı (HTTP ${response.status}). ${
            body ? `Servis yanıtı: ${body}` : ''
          }`.trim(),
        }
      }

      const buffer = Buffer.from(await response.arrayBuffer())
      const dataUrl = `data:${WMS_FORMAT};base64,${buffer.toString('base64')}`
      return {
        mapImageDataUrl: dataUrl,
        mapGetMapUrl: wmsUrl.toString(),
      }
    } catch (error) {
      return {
        mapImageDataUrl: undefined,
        mapGetMapUrl: wmsUrl.toString(),
        message: buildNetworkErrorMessage(error),
      }
    }
  }

  return {
    mapImageDataUrl: undefined,
    mapGetMapUrl: wmsUrl.toString(),
  }
}

function buildProviderMeta() {
  const wfs = safeOrigin(DEFAULT_WFS_URL)
  const wms = safeOrigin(DEFAULT_WMS_URL)

  return {
    wfs,
    wms,
  }
}

function createUrl(input: string): URL {
  try {
    const existing = new URL(input)
    return new URL(existing.toString())
  } catch {
    return new URL(`https://${input}`)
  }
}

function safeOrigin(input: string): string {
  try {
    const url = new URL(input)
    return `${url.origin}${url.pathname}`
  } catch {
    return input
  }
}

function buildAuthHeaders(): Record<string, string> | undefined {
  if (!MEGSIS_USERNAME || !MEGSIS_PASSWORD) {
    return undefined
  }

  const token = Buffer.from(`${MEGSIS_USERNAME}:${MEGSIS_PASSWORD}`).toString('base64')
  return {
    Authorization: `Basic ${token}`,
  }
}

async function safeReadText(response: Response): Promise<string> {
  try {
    return await response.text()
  } catch {
    return ''
  }
}

function buildNetworkErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    const cause = (error as Error & { cause?: unknown }).cause as
      | { code?: string; hostname?: string }
      | undefined

    const details = [
      cause?.code ? `kod: ${cause.code}` : null,
      cause?.hostname ? `sunucu: ${cause.hostname}` : null,
    ]
      .filter(Boolean)
      .join(', ')

    return `Servis çağrısı sırasında hata oluştu: ${error.message}${
      details ? ` (${details})` : ''
    }`
  }

  return 'Servis çağrısı sırasında bilinmeyen bir hata oluştu.'
}

function computeBoundingBox(features: Feature[]): BoundingBox | null {
  let minX = Number.POSITIVE_INFINITY
  let minY = Number.POSITIVE_INFINITY
  let maxX = Number.NEGATIVE_INFINITY
  let maxY = Number.NEGATIVE_INFINITY
  let populated = false

  for (const feature of features) {
    const coordinates = flattenCoordinates(feature.geometry?.coordinates)
    if (!coordinates.length) continue

    for (const [x, y] of coordinates) {
      if (typeof x !== 'number' || typeof y !== 'number') continue
      populated = true
      if (x < minX) minX = x
      if (y < minY) minY = y
      if (x > maxX) maxX = x
      if (y > maxY) maxY = y
    }
  }

  return populated ? [minX, minY, maxX, maxY] : null
}

function flattenCoordinates(coordinates: unknown): Array<[number, number]> {
  const flat: Array<[number, number]> = []

  if (!Array.isArray(coordinates)) {
    return flat
  }

  const stack: unknown[] = [...coordinates]

  while (stack.length > 0) {
    const current = stack.pop()

    if (
      Array.isArray(current) &&
      current.length >= 2 &&
      typeof current[0] === 'number' &&
      typeof current[1] === 'number'
    ) {
      flat.push([current[0], current[1]])
    } else if (Array.isArray(current)) {
      stack.push(...current)
    }
  }

  return flat
}

function padBoundingBox([minX, minY, maxX, maxY]: BoundingBox): BoundingBox {
  const width = Math.abs(maxX - minX)
  const height = Math.abs(maxY - minY)

  const paddingX = width === 0 ? 0.0005 : width * 0.1
  const paddingY = height === 0 ? 0.0005 : height * 0.1

  return [minX - paddingX, minY - paddingY, maxX + paddingX, maxY + paddingY]
}

