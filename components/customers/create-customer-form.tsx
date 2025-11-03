'use client'

import { useActionState, useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useFormStatus } from 'react-dom'
import { createCustomerAction, type ActionResult } from '@/app/actions'
import { TURKEY_PROVINCES } from '@/lib/constants/turkey-provinces'

const initialState: ActionResult = {}

const SubmitButton = () => {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex items-center justify-center rounded-full bg-purple-600 px-5 py-2.5 text-sm font-semibold text-white shadow shadow-purple-200/60 transition hover:bg-purple-700 disabled:opacity-60"
    >
      {pending ? 'Kaydediliyor...' : 'Müşteriyi kaydet'}
    </button>
  )
}

const defaultOption =
  'text-slate-500 focus:text-slate-900 focus:outline-none focus:ring-0 bg-white'

export default function CreateCustomerForm() {
  const router = useRouter()
  const [state, formAction] = useActionState(createCustomerAction, initialState)
  const [selectedProvince, setSelectedProvince] = useState('')
  const [selectedDistrict, setSelectedDistrict] = useState('')

  const availableDistricts = useMemo(() => {
    return (
      TURKEY_PROVINCES.find((province) => province.name === selectedProvince)
        ?.districts ?? []
    )
  }, [selectedProvince])

  useEffect(() => {
    if (selectedDistrict && !availableDistricts.includes(selectedDistrict)) {
      setSelectedDistrict('')
    }
  }, [availableDistricts, selectedDistrict])

  useEffect(() => {
    if (state?.success) {
      const form = document.getElementById('create-customer-form') as
        | HTMLFormElement
        | undefined
      form?.reset()
      setSelectedProvince('')
      setSelectedDistrict('')
      router.refresh()
    }
  }, [state, router])

  return (
    <form
      id="create-customer-form"
      action={formAction}
      className="grid gap-5 text-sm lg:grid-cols-2"
    >
      <div className="space-y-2">
        <label
          htmlFor="first_name"
          className="text-xs font-semibold uppercase tracking-wide text-purple-500"
        >
          Ad
        </label>
        <input
          id="first_name"
          name="first_name"
          required
          placeholder="Ad"
          className="w-full rounded-2xl border border-purple-100 bg-purple-50 px-4 py-3 outline-none transition focus:border-purple-300 focus:bg-white"
        />
      </div>
      <div className="space-y-2">
        <label
          htmlFor="last_name"
          className="text-xs font-semibold uppercase tracking-wide text-purple-500"
        >
          Soyad
        </label>
        <input
          id="last_name"
          name="last_name"
          required
          placeholder="Soyad"
          className="w-full rounded-2xl border border-purple-100 bg-purple-50 px-4 py-3 outline-none transition focus:border-purple-300 focus:bg-white"
        />
      </div>
      <div className="space-y-2">
        <label
          htmlFor="national_id"
          className="text-xs font-semibold uppercase tracking-wide text-purple-500"
        >
          TC Kimlik No
        </label>
        <input
          id="national_id"
          name="national_id"
          required
          maxLength={11}
          inputMode="numeric"
          pattern="[0-9]{11}"
          placeholder="TC Kimlik No"
          className="w-full rounded-2xl border border-purple-100 bg-purple-50 px-4 py-3 outline-none transition focus:border-purple-300 focus:bg-white"
        />
      </div>
      <div className="space-y-2">
        <label
          htmlFor="phone"
          className="text-xs font-semibold uppercase tracking-wide text-purple-500"
        >
          Telefon
        </label>
        <input
          id="phone"
          name="phone"
          placeholder="+90 5xx xxx xx xx"
          className="w-full rounded-2xl border border-purple-100 bg-purple-50 px-4 py-3 outline-none transition focus:border-purple-300 focus:bg-white"
        />
      </div>
      <div className="space-y-2">
        <label
          htmlFor="email"
          className="text-xs font-semibold uppercase tracking-wide text-purple-500"
        >
          E-posta
        </label>
        <input
          id="email"
          name="email"
          type="email"
          placeholder="musteri@ornek.com"
          className="w-full rounded-2xl border border-purple-100 bg-purple-50 px-4 py-3 outline-none transition focus:border-purple-300 focus:bg-white"
        />
      </div>

      <div className="space-y-2">
        <label
          htmlFor="city"
          className="text-xs font-semibold uppercase tracking-wide text-purple-500"
        >
          İl
        </label>
        <select
          id="city"
          name="city"
          required
          value={selectedProvince}
          onChange={(event) => {
            setSelectedProvince(event.target.value)
            setSelectedDistrict('')
          }}
          className={`w-full rounded-2xl border border-purple-100 px-4 py-3 outline-none transition focus:border-purple-300 focus:bg-white ${defaultOption}`}
        >
          <option value="">İl seçin</option>
          {TURKEY_PROVINCES.map((province) => (
            <option key={province.name} value={province.name}>
              {province.name}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <label
          htmlFor="district"
          className="text-xs font-semibold uppercase tracking-wide text-purple-500"
        >
          İlçe
        </label>
        <select
          id="district"
          name="district"
          required
          value={selectedDistrict}
          onChange={(event) => setSelectedDistrict(event.target.value)}
          disabled={!selectedProvince}
          className={`w-full rounded-2xl border border-purple-100 px-4 py-3 outline-none transition focus:border-purple-300 focus:bg-white disabled:cursor-not-allowed disabled:bg-purple-50 ${defaultOption}`}
        >
          <option value="">İlçe seçin</option>
          {availableDistricts.map((district) => (
            <option key={district} value={district}>
              {district}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <label
          htmlFor="postal_code"
          className="text-xs font-semibold uppercase tracking-wide text-purple-500"
        >
          Posta Kodu
        </label>
        <input
          id="postal_code"
          name="postal_code"
          placeholder="34000"
          inputMode="numeric"
          pattern="[0-9]{5}"
          className="w-full rounded-2xl border border-purple-100 bg-purple-50 px-4 py-3 outline-none transition focus:border-purple-300 focus:bg-white"
        />
      </div>

      <div className="space-y-2 lg:col-span-2">
        <label
          htmlFor="address"
          className="text-xs font-semibold uppercase tracking-wide text-purple-500"
        >
          Adres Detayı
        </label>
        <textarea
          id="address"
          name="address"
          rows={3}
          placeholder="Mahalle, sokak, kapı no vb."
          className="w-full rounded-2xl border border-purple-100 bg-purple-50 px-4 py-3 outline-none transition focus:border-purple-300 focus:bg-white"
        />
      </div>

      {state?.error ? (
        <p className="rounded-2xl border border-red-200 bg-red-100/70 px-4 py-2 text-xs text-red-700 lg:col-span-2">
          {state.error}
        </p>
      ) : null}
      {state?.success ? (
        <p className="rounded-2xl border border-emerald-200 bg-emerald-100/70 px-4 py-2 text-xs text-emerald-700 lg:col-span-2">
          Müşteri kaydedildi.
        </p>
      ) : null}

      <div className="lg:col-span-2">
        <SubmitButton />
      </div>
    </form>
  )
}
