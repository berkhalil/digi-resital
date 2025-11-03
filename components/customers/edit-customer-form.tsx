'use client'

import { useActionState, useEffect, useMemo, useState } from 'react'
import { useFormStatus } from 'react-dom'
import { updateCustomerAction, type ActionResult } from '@/app/actions'
import { TURKEY_PROVINCES } from '@/lib/constants/turkey-provinces'

type Customer = {
  id: string
  first_name: string
  last_name: string
  national_id: string
  email: string | null
  phone: string | null
  city: string | null
  district: string | null
  postal_code: string | null
  address: string | null
}

const initialState: ActionResult = {}

const SubmitButton = () => {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex items-center justify-center rounded-full bg-purple-600 px-6 py-2.5 text-sm font-semibold text-white shadow shadow-purple-200/60 transition hover:bg-purple-700 disabled:opacity-60"
    >
      {pending ? 'Güncelleniyor...' : 'Müşteriyi güncelle'}
    </button>
  )
}

const selectClasses =
  'w-full rounded-2xl border border-purple-100 px-4 py-3 outline-none transition focus:border-purple-300 focus:bg-white disabled:cursor-not-allowed disabled:bg-purple-50'

export default function EditCustomerForm({ customer }: { customer: Customer }) {
  const [state, formAction] = useActionState(updateCustomerAction, initialState)
  const [selectedProvince, setSelectedProvince] = useState(
    customer.city ?? ''
  )
  const [selectedDistrict, setSelectedDistrict] = useState(
    customer.district ?? ''
  )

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
      const toast = document.getElementById('customer-update-toast')
      if (toast) {
        toast.classList.remove('hidden')
        setTimeout(() => {
          toast.classList.add('hidden')
        }, 4000)
      }
    }
  }, [state])

  return (
    <form action={formAction} className="space-y-5 text-sm">
      <input type="hidden" name="customer_id" value={customer.id} />
      <div className="grid gap-5 md:grid-cols-2">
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
            defaultValue={customer.first_name}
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
            defaultValue={customer.last_name}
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
            defaultValue={customer.national_id}
            maxLength={11}
            pattern="[0-9]{11}"
            inputMode="numeric"
            required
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
            defaultValue={customer.phone ?? ''}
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
            defaultValue={customer.email ?? ''}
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
            className={selectClasses}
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
            className={selectClasses}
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
            defaultValue={customer.postal_code ?? ''}
            placeholder="34000"
            inputMode="numeric"
            pattern="[0-9]{5}"
            className="w-full rounded-2xl border border-purple-100 bg-purple-50 px-4 py-3 outline-none transition focus:border-purple-300 focus:bg-white"
          />
        </div>

        <div className="space-y-2 md:col-span-2">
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
            defaultValue={customer.address ?? ''}
            placeholder="Mahalle, sokak, kapı no vb."
            className="w-full rounded-2xl border border-purple-100 bg-purple-50 px-4 py-3 outline-none transition focus:border-purple-300 focus:bg-white"
          />
        </div>
      </div>

      {state?.error ? (
        <p className="rounded-2xl border border-red-200 bg-red-100/70 px-4 py-2 text-xs text-red-700">
          {state.error}
        </p>
      ) : null}
      <div
        id="customer-update-toast"
        className="hidden rounded-2xl border border-emerald-200 bg-emerald-100/70 px-4 py-2 text-xs text-emerald-700"
      >
        Müşteri bilgileri güncellendi.
      </div>

      <SubmitButton />
    </form>
  )
}
