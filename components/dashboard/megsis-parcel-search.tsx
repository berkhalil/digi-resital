'use client'

import {
  ChangeEvent,
  FormEvent,
  useEffect,
  useMemo,
  useState,
  useTransition,
} from 'react'

type ParcelSearchForm = {
  city: string
  district: string
  neighborhood: string
  block: string
  parcel: string
}

type MegsisFeature = {
  id?: string | number
  geometry?: {
    type: string
    coordinates: unknown
  } | null
  properties?: Record<string, unknown> | null
}

type ParcelSearchResponse = {
  features: MegsisFeature[]
  mapImageDataUrl?: string
  mapGetMapUrl?: string
  cqlFilter?: string
  provider?: {
    wfs: string
    wms: string
  }
  message?: string
}

type ProvinceOption = {
  id: number
  plate: string
  name: string
  districts: DistrictOption[]
}

type DistrictOption = {
  id: number
  name: string
  neighborhoods: NeighborhoodOption[]
}

type NeighborhoodOption = {
  id: number
  name: string
}

const initialForm: ParcelSearchForm = {
  city: '',
  district: '',
  neighborhood: '',
  block: '',
  parcel: '',
}

const propertyCandidates: Array<{ key: string; label: string }> = [
  { key: 'tapuilad', label: 'Il' },
  { key: 'tapuilcead', label: 'Ilce' },
  { key: 'tapumahallead', label: 'Mahalle' },
  { key: 'ada', label: 'Ada' },
  { key: 'parsel', label: 'Parsel' },
  { key: 'alan', label: 'Alan (m2)' },
]

const tabs = [
  { label: 'Parsel Arama', active: true },
  { label: 'Adresten', active: false },
]

export function MegsisParcelSearchPanel() {
  const [form, setForm] = useState<ParcelSearchForm>(initialForm)
  const [result, setResult] = useState<ParcelSearchResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [optionsError, setOptionsError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  const [provinces, setProvinces] = useState<ProvinceOption[]>([])
  const [districtOptions, setDistrictOptions] = useState<DistrictOption[]>([])
  const [neighborhoodOptions, setNeighborhoodOptions] = useState<NeighborhoodOption[]>([])
  const [selectedProvinceId, setSelectedProvinceId] = useState<string>('')
  const [selectedDistrictId, setSelectedDistrictId] = useState<string>('')
  const [selectedNeighborhoodId, setSelectedNeighborhoodId] = useState<string>('')

  useEffect(() => {
    let isMounted = true
    const controller = new AbortController()

    const loadLocations = async () => {
      try {
        const response = await fetch('/data/turkey-locations.json', {
          cache: 'force-cache',
          signal: controller.signal,
        })

        if (!response.ok) {
          throw new Error(`Konum verileri alınamadı (HTTP ${response.status}).`)
        }

        const payload = (await response.json()) as { provinces?: ProvinceOption[] }
        if (!payload.provinces || !Array.isArray(payload.provinces)) {
          throw new Error('Konum verileri beklenen formatta değil.')
        }

        if (isMounted) {
          setProvinces(payload.provinces)
        }
      } catch (caught) {
        if (controller.signal.aborted) return
        const message =
          caught instanceof Error
            ? `Konum listesi yüklenirken hata oluştu: ${caught.message}`
            : 'Konum listesi yüklenirken bilinmeyen bir hata oluştu.'
        if (isMounted) {
          setOptionsError(message)
        }
      }
    }

    loadLocations()

    return () => {
      isMounted = false
      controller.abort()
    }
  }, [])

  const isSearchDisabled = useMemo(() => {
    return (
      !form.city.trim() ||
      !form.district.trim() ||
      !form.neighborhood.trim() ||
      !form.block.trim() ||
      !form.parcel.trim() ||
      isPending
    )
  }, [form, isPending])

  const handleInputChange =
    (field: keyof ParcelSearchForm) => (event: ChangeEvent<HTMLInputElement>) => {
      const value = event.target.value
      setForm((previous) => ({
        ...previous,
        [field]: value,
      }))
    }

  const handleProvinceSelect = (event: ChangeEvent<HTMLSelectElement>) => {
    const provinceId = event.target.value
    setSelectedProvinceId(provinceId)
    setSelectedDistrictId('')
    setSelectedNeighborhoodId('')
    setDistrictOptions([])
    setNeighborhoodOptions([])

    const province = provinces.find((item) => String(item.id) === provinceId)
    setForm((previous) => ({
      ...previous,
      city: province?.name ?? '',
      district: '',
      neighborhood: '',
    }))

    if (province) {
      setDistrictOptions(province.districts)
    }
  }

  const handleDistrictSelect = (event: ChangeEvent<HTMLSelectElement>) => {
    const districtId = event.target.value
    setSelectedDistrictId(districtId)
    setSelectedNeighborhoodId('')
    setNeighborhoodOptions([])

    const district = districtOptions.find((item) => String(item.id) === districtId)
    setForm((previous) => ({
      ...previous,
      district: district?.name ?? '',
      neighborhood: '',
    }))

    if (district) {
      setNeighborhoodOptions(district.neighborhoods)
    }
  }

  const handleNeighborhoodSelect = (event: ChangeEvent<HTMLSelectElement>) => {
    const neighborhoodId = event.target.value
    setSelectedNeighborhoodId(neighborhoodId)
    const neighborhood = neighborhoodOptions.find((item) => String(item.id) === neighborhoodId)
    setForm((previous) => ({
      ...previous,
      neighborhood: neighborhood?.name ?? '',
    }))
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    startTransition(async () => {
      try {
        const response = await fetch('/api/megsis/parcel', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(form),
        })

        const raw = await response.text()
        let payload: (ParcelSearchResponse & { error?: string }) | null = null

        if (raw.trim().length > 0) {
          try {
            payload = JSON.parse(raw) as ParcelSearchResponse & { error?: string }
          } catch {
            setResult(null)
            setError('MEGSIS servisi beklenmeyen bir yanıt döndürdü.')
            return
          }
        }

        if (!response.ok) {
          const fallbackMessage = payload?.error ?? raw.trim()
          setResult(null)
          setError(
            fallbackMessage && fallbackMessage.length > 0
              ? fallbackMessage
              : 'MEGSIS servisine erişilirken bir hata oluştu.'
          )
          return
        }

        if (!payload) {
          setResult(null)
          setError('MEGSIS servisi boş bir yanıt döndürdü. Sorgu parametrelerini kontrol edin.')
          return
        }

        setResult(payload)
        setError(null)
      } catch (caught) {
        setResult(null)
        setError(caught instanceof Error ? caught.message : 'Beklenmeyen bir hata meydana geldi.')
      }
    })
  }

  const primaryFeature = result?.features?.[0]
  const hasFeatureDetails = Boolean(primaryFeature?.properties && Object.keys(primaryFeature.properties).length > 0)

  return (
    <div className="mx-auto max-w-4xl rounded-[26px] border border-white/20 bg-white/95 p-6 text-purple-900 shadow-2xl shadow-purple-900/30">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <nav className="flex flex-wrap items-center gap-2 rounded-[18px] bg-gradient-to-r from-[#fdc639] to-[#fcb125] px-4 py-3 text-sm font-semibold text-purple-900">
          {tabs.map((tab) => (
            <button
              key={tab.label}
              className={`rounded-[14px] px-4 py-1 shadow-sm shadow-yellow-500/20 transition ${
                tab.active ? 'bg-white text-purple-900' : 'text-purple-900/70 opacity-70'
              }`}
              type="button"
              title={
                tab.active
                  ? 'MEGSIS parsel servisine bağlanıldı.'
                  : 'Bu seçenek dokümandaki adresten arama adımları eklenince aktif olacak.'
              }
              disabled={!tab.active}
            >
              {tab.label}
            </button>
          ))}
        </nav>
        <div className="rounded-[14px] border border-purple-900/30 bg-purple-100/60 px-5 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-purple-600 shadow shadow-purple-900/10">
          MEGSIS WMS / WFS
        </div>
      </div>

      <form
        className="mt-4 grid gap-3 md:grid-cols-[repeat(6,minmax(0,1fr))]"
        onSubmit={handleSubmit}
      >
        <select
          className="rounded-[12px] border border-purple-200 bg-slate-50 px-4 py-2 text-sm text-purple-900 outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-300 disabled:cursor-not-allowed disabled:bg-slate-100"
          value={selectedProvinceId}
          onChange={handleProvinceSelect}
          required
          disabled={provinces.length === 0}
        >
          <option value="" disabled>
            {provinces.length === 0 ? 'İller yükleniyor...' : 'Il seçin'}
          </option>
          {provinces.map((province) => (
            <option key={province.id} value={province.id}>
              {province.name}
            </option>
          ))}
        </select>
        <select
          className="rounded-[12px] border border-purple-200 bg-slate-50 px-4 py-2 text-sm text-purple-900 outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-300 disabled:cursor-not-allowed disabled:bg-slate-100"
          value={selectedDistrictId}
          onChange={handleDistrictSelect}
          required
          disabled={districtOptions.length === 0}
        >
          <option value="" disabled>
            {selectedProvinceId ? 'Ilçe seçin' : 'Önce il seçin'}
          </option>
          {districtOptions.map((district) => (
            <option key={district.id} value={district.id}>
              {district.name}
            </option>
          ))}
        </select>
        <select
          className="rounded-[12px] border border-purple-200 bg-slate-50 px-4 py-2 text-sm text-purple-900 outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-300 disabled:cursor-not-allowed disabled:bg-slate-100"
          value={selectedNeighborhoodId}
          onChange={handleNeighborhoodSelect}
          required
          disabled={neighborhoodOptions.length === 0}
        >
          <option value="" disabled>
            {selectedDistrictId ? 'Mahalle seçin' : 'Önce ilçe seçin'}
          </option>
          {neighborhoodOptions.map((neighborhood) => (
            <option key={neighborhood.id} value={neighborhood.id}>
              {neighborhood.name}
            </option>
          ))}
        </select>
        <input
          className="rounded-[12px] border border-purple-200 bg-slate-50 px-4 py-2 text-sm text-purple-900 outline-none placeholder:text-slate-400 focus:border-purple-400 focus:ring-2 focus:ring-purple-300"
          placeholder="Ada"
          value={form.block}
          onChange={handleInputChange('block')}
          required
        />
        <input
          className="rounded-[12px] border border-purple-200 bg-slate-50 px-4 py-2 text-sm text-purple-900 outline-none placeholder:text-slate-400 focus:border-purple-400 focus:ring-2 focus:ring-purple-300"
          placeholder="Parsel"
          value={form.parcel}
          onChange={handleInputChange('parcel')}
          required
        />
        <button
          className="rounded-[12px] bg-[#ff2f53] px-4 py-2 text-sm font-semibold text-white shadow shadow-red-400/40 transition hover:bg-[#e02040] disabled:cursor-not-allowed disabled:bg-[#e17a8e]"
          type="submit"
          disabled={isSearchDisabled}
        >
          {isPending ? 'Sorgulanıyor...' : 'Ara'}
        </button>
      </form>

      {optionsError && (
        <p className="mt-4 rounded-[16px] border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
          {optionsError}
        </p>
      )}

      {error && (
        <p className="mt-4 rounded-[16px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {result?.message && !error && (
        <p className="mt-4 rounded-[16px] border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
          {result.message}
        </p>
      )}

      {primaryFeature && (
        <div className="mt-6 grid gap-4 lg:grid-cols-[1.2fr_minmax(0,1fr)]">
          <div className="rounded-2xl border border-purple-200/60 bg-white p-4 shadow-inner shadow-purple-200/40">
            <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-purple-500">
              Parsel Özeti
            </h3>
            {hasFeatureDetails ? (
              <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-2 text-sm md:grid-cols-2">
                {propertyCandidates
                  .filter(({ key }) => key in (primaryFeature.properties ?? {}))
                  .map(({ key, label }) => (
                    <div key={key} className="rounded-xl bg-purple-50/80 px-3 py-2 text-purple-900">
                      <dt className="text-[11px] uppercase tracking-[0.12em] text-purple-500/80">
                        {label}
                      </dt>
                      <dd className="mt-1 font-semibold">
                        {String(primaryFeature.properties?.[key] ?? '')}
                      </dd>
                    </div>
                  ))}
                {Object.entries(primaryFeature.properties ?? {})
                  .filter(
                    ([key]) => !propertyCandidates.some((candidate) => candidate.key === key)
                  )
                  .slice(0, 6)
                  .map(([key, value]) => (
                    <div key={key} className="rounded-xl bg-purple-50/60 px-3 py-2 text-purple-900">
                      <dt className="text-[11px] uppercase tracking-[0.12em] text-purple-500/80">
                        {key}
                      </dt>
                      <dd className="mt-1 font-semibold">{String(value ?? '')}</dd>
                    </div>
                  ))}
              </dl>
            ) : (
              <p className="mt-3 text-sm text-purple-600">
                Parsel için ilave özellik bilgisi dönmedi. İlgili katmanda gösterilecek veri bulunmuyor olabilir.
              </p>
            )}
          </div>

          <div className="flex flex-col gap-3">
            {result?.mapImageDataUrl ? (
              <div className="relative overflow-hidden rounded-2xl border border-purple-200 shadow-lg shadow-purple-200/40">
                <img
                  alt="MEGSIS parsel harita önizlemesi"
                  src={result.mapImageDataUrl}
                  className="h-full w-full object-cover"
                />
              </div>
            ) : result?.mapGetMapUrl ? (
              <a
                href={result.mapGetMapUrl}
                target="_blank"
                rel="noreferrer"
                className="flex h-full items-center justify-center rounded-2xl border border-dashed border-purple-200 bg-purple-50/60 p-6 text-center text-sm text-purple-500 transition hover:border-purple-300 hover:text-purple-700"
              >
                Tarayıcıda harita önizlemesi aç
              </a>
            ) : (
              <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-purple-200 bg-purple-50/60 p-6 text-center text-sm text-purple-500">
                Harita önizlemesi oluşturulamadı.
              </div>
            )}

            <div className="rounded-2xl border border-purple-200/70 bg-purple-50/60 px-4 py-3 text-xs text-purple-600">
              <p className="font-semibold uppercase tracking-[0.18em] text-purple-500">Servis Bilgisi</p>
              <ul className="mt-2 space-y-1">
                {result?.provider?.wfs && (
                  <li>
                    <span className="font-semibold">WFS:</span>{' '}
                    <span className="break-all text-purple-700">{result.provider.wfs}</span>
                  </li>
                )}
                {result?.provider?.wms && (
                  <li>
                    <span className="font-semibold">WMS:</span>{' '}
                    <span className="break-all text-purple-700">{result.provider.wms}</span>
                  </li>
                )}
                {result?.cqlFilter && (
                  <li className="pt-1">
                    <span className="font-semibold">CQL Filter:</span>
                    <div className="mt-1 max-h-32 overflow-auto rounded-xl bg-white/80 p-2 font-mono text-[11px] leading-tight text-purple-700">
                      {result.cqlFilter}
                    </div>
                  </li>
                )}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
