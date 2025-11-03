'use client'

import { useMemo, useState } from 'react'
import { LOCATION_PRESETS, TURKISH_CITIES, type LocationSelection } from '@/lib/data/turkey-locations'

const CUSTOM_VALUE = '__custom__'

type FieldNames = {
  city: string
  district: string
  neighborhood: string
}

type RegionSelectFieldsProps = {
  initialValues?: LocationSelection
  fieldNames?: FieldNames
}

const defaultFieldNames: FieldNames = {
  city: 'city',
  district: 'district',
  neighborhood: 'neighborhood',
}

export function RegionSelectFields({
  initialValues,
  fieldNames = defaultFieldNames,
}: RegionSelectFieldsProps) {
  const initialCity = initialValues?.city ?? ''
  const cityInList = initialCity && TURKISH_CITIES.includes(initialCity as (typeof TURKISH_CITIES)[number])
  const [cityCode, setCityCode] = useState<string>(cityInList ? initialCity : initialCity ? CUSTOM_VALUE : '')
  const [cityValue, setCityValue] = useState<string>(initialCity)

  const cityDistrictMap = useMemo(() => {
    return cityValue ? LOCATION_PRESETS[cityValue] ?? {} : {}
  }, [cityValue])

  const districtOptions = useMemo(() => Object.keys(cityDistrictMap), [cityDistrictMap])

  const initialDistrict = initialValues?.district ?? ''
  const districtInList = initialDistrict && districtOptions.includes(initialDistrict)
  const [districtCode, setDistrictCode] = useState<string>(
    districtInList ? initialDistrict : initialDistrict ? CUSTOM_VALUE : ''
  )
  const [districtValue, setDistrictValue] = useState<string>(initialDistrict)

  const neighborhoodOptions = useMemo(() => {
    if (!districtValue) return []
    const neighborhoods = cityDistrictMap[districtValue]
    return neighborhoods ?? []
  }, [cityDistrictMap, districtValue])

  const initialNeighborhood = initialValues?.neighborhood ?? ''
  const neighborhoodInList = initialNeighborhood && neighborhoodOptions.includes(initialNeighborhood)
  const [neighborhoodCode, setNeighborhoodCode] = useState<string>(
    neighborhoodInList ? initialNeighborhood : initialNeighborhood ? CUSTOM_VALUE : ''
  )
  const [neighborhoodValue, setNeighborhoodValue] = useState<string>(initialNeighborhood)

  const handleCityChange = (value: string) => {
    setCityCode(value)
    if (value === CUSTOM_VALUE) {
      setCityValue('')
    } else {
      setCityValue(value)
    }

    setDistrictCode('')
    setDistrictValue('')
    setNeighborhoodCode('')
    setNeighborhoodValue('')
  }

  const handleDistrictChange = (value: string) => {
    setDistrictCode(value)
    if (value === CUSTOM_VALUE) {
      setDistrictValue('')
    } else {
      setDistrictValue(value)
    }
    setNeighborhoodCode('')
    setNeighborhoodValue('')
  }

  const handleNeighborhoodChange = (value: string) => {
    setNeighborhoodCode(value)
    if (value === CUSTOM_VALUE) {
      setNeighborhoodValue('')
    } else {
      setNeighborhoodValue(value)
    }
  }

  return (
    <>
      <input type="hidden" name={fieldNames.city} value={cityValue} />
      <input type="hidden" name={fieldNames.district} value={districtValue} />
      <input type="hidden" name={fieldNames.neighborhood} value={neighborhoodValue} />

      <div className="flex flex-col gap-2">
        <label className="text-xs font-semibold uppercase tracking-[0.2em] text-purple-500">
          Il
        </label>
        <select
          value={cityCode}
          onChange={(event) => handleCityChange(event.target.value)}
          className="rounded-2xl border border-purple-200 bg-white px-4 py-3 text-sm text-purple-900 shadow-sm shadow-purple-200/50 focus:border-purple-500 focus:outline-none"
        >
          <option value="">Il sec</option>
          {TURKISH_CITIES.map((city) => (
            <option key={city} value={city}>
              {city}
            </option>
          ))}
          <option value={CUSTOM_VALUE}>Diger (manuel giris)</option>
        </select>
        {cityCode === CUSTOM_VALUE ? (
          <input
            value={cityValue}
            onChange={(event) => setCityValue(event.target.value)}
            placeholder="Il adi"
            className="rounded-2xl border border-purple-200 bg-white px-4 py-3 text-sm text-purple-900 shadow-sm shadow-purple-200/50 focus:border-purple-500 focus:outline-none"
          />
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <label className="text-xs font-semibold uppercase tracking-[0.2em] text-purple-500">
          Ilce
        </label>
        <select
          value={districtCode}
          onChange={(event) => handleDistrictChange(event.target.value)}
          disabled={!cityValue}
          className="rounded-2xl border border-purple-200 bg-white px-4 py-3 text-sm text-purple-900 shadow-sm shadow-purple-200/50 focus:border-purple-500 focus:outline-none disabled:cursor-not-allowed disabled:bg-purple-50"
        >
          <option value="">Ilce sec</option>
          {districtOptions.map((district) => (
            <option key={district} value={district}>
              {district}
            </option>
          ))}
          <option value={CUSTOM_VALUE}>Diger (manuel giris)</option>
        </select>
        {(!districtOptions.length || districtCode === CUSTOM_VALUE) && cityValue ? (
          <input
            value={districtValue}
            onChange={(event) => setDistrictValue(event.target.value)}
            placeholder="Ilce adi"
            className="rounded-2xl border border-purple-200 bg-white px-4 py-3 text-sm text-purple-900 shadow-sm shadow-purple-200/50 focus:border-purple-500 focus:outline-none"
          />
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <label className="text-xs font-semibold uppercase tracking-[0.2em] text-purple-500">
          Mahalle (opsiyonel)
        </label>
        <select
          value={neighborhoodCode}
          onChange={(event) => handleNeighborhoodChange(event.target.value)}
          disabled={!districtValue}
          className="rounded-2xl border border-purple-200 bg-white px-4 py-3 text-sm text-purple-900 shadow-sm shadow-purple-200/50 focus:border-purple-500 focus:outline-none disabled:cursor-not-allowed disabled:bg-purple-50"
        >
          <option value="">Mahalle sec</option>
          {neighborhoodOptions.map((neighborhood) => (
            <option key={neighborhood} value={neighborhood}>
              {neighborhood}
            </option>
          ))}
          <option value={CUSTOM_VALUE}>Diger (manuel giris)</option>
        </select>
        {((!neighborhoodOptions.length && districtValue) || neighborhoodCode === CUSTOM_VALUE) ? (
          <input
            value={neighborhoodValue}
            onChange={(event) => setNeighborhoodValue(event.target.value)}
            placeholder="Mahalle adi"
            className="rounded-2xl border border-purple-200 bg-white px-4 py-3 text-sm text-purple-900 shadow-sm shadow-purple-200/50 focus:border-purple-500 focus:outline-none"
          />
        ) : null}
      </div>
    </>
  )
}
