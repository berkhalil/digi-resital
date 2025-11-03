'use client'

import { useActionState, useEffect } from 'react'
import { useFormStatus } from 'react-dom'
import { uploadDocumentAction, type ActionResult } from '@/app/actions'

type Customer = {
  id: string
  first_name: string
  last_name: string
}

type UploadDocumentFormProps = {
  customers: Customer[]
}

const initialState: ActionResult = {}

const SubmitButton = () => {
  const { pending } = useFormStatus()

  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex items-center justify-center rounded-full bg-purple-600 px-5 py-2.5 text-sm font-semibold text-white shadow shadow-purple-200/60 transition hover:bg-purple-700 disabled:opacity-60"
    >
      {pending ? 'Yukleniyor...' : 'Sozlesmeyi kaydet'}
    </button>
  )
}

export default function UploadDocumentForm({ customers }: UploadDocumentFormProps) {
  const [state, formAction] = useActionState(uploadDocumentAction, initialState)

  useEffect(() => {
    if (state?.success) {
      const form = document.getElementById('document-upload-form') as
        | HTMLFormElement
        | undefined
      form?.reset()
    }
  }, [state])

  return (
    <form
      id="document-upload-form"
      action={formAction}
      encType="multipart/form-data"
      className="space-y-6 text-sm"
    >
      <div className="grid gap-5 md:grid-cols-2">
        <div className="space-y-2">
          <label
            htmlFor="title"
            className="text-xs font-semibold uppercase tracking-wide text-purple-500"
          >
            Belge basligi
          </label>
          <select
            id="title"
            name="title"
            required
            defaultValue=""
            className="w-full rounded-2xl border border-purple-100 bg-purple-50 px-4 py-3 text-sm text-purple-900 outline-none transition focus:border-purple-300 focus:bg-white"
          >
            <option value="" disabled>
              Belge turu secin
            </option>
            <option value="Satilik">Satilik</option>
            <option value="Kiralik">Kiralik</option>
            <option value="Devir">Devir</option>
          </select>
        </div>
        <div className="space-y-2">
          <label
            htmlFor="contract_type"
            className="text-xs font-semibold uppercase tracking-wide text-purple-500"
          >
            Sozlesme turu
          </label>
          <select
            id="contract_type"
            name="contract_type"
            required
            defaultValue=""
            className="w-full rounded-2xl border border-purple-100 bg-purple-50 px-4 py-3 text-sm text-purple-900 outline-none transition focus:border-purple-300 focus:bg-white"
          >
            <option value="" disabled>
              Sozlesme secin
            </option>
            <option value="Satilik Yetki Belgesi">Satilik Yetki Belgesi</option>
            <option value="Kiralik Yetki Belgesi">Kiralik Yetki Belgesi</option>
            <option value="Kira Sozlesmesi">Kira Sozlesmesi</option>
          </select>
        </div>
        <div className="space-y-2">
          <label
            htmlFor="customer_id"
            className="text-xs font-semibold uppercase tracking-wide text-purple-500"
          >
            Musteri sec
          </label>
          <select
            id="customer_id"
            name="customer_id"
            required
            className="w-full rounded-2xl border border-purple-100 bg-purple-50 px-4 py-3 text-sm text-purple-900 outline-none transition focus:border-purple-300 focus:bg-white"
            defaultValue=""
          >
            <option value="" disabled>
              Musteri seciniz
            </option>
            {customers.map((customer) => (
              <option key={customer.id} value={customer.id}>
                {customer.first_name} {customer.last_name}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2 md:col-span-2">
          <label
            htmlFor="pdf_file"
            className="text-xs font-semibold uppercase tracking-wide text-purple-500"
          >
            PDF dosyasi
          </label>
          <input
            id="pdf_file"
            name="pdf_file"
            type="file"
            accept="application/pdf"
            required
            className="block w-full rounded-2xl border border-purple-100 bg-purple-50 px-4 py-3 text-sm text-purple-900 outline-none transition file:mr-4 file:rounded-full file:border-0 file:bg-purple-600 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-purple-700 focus:border-purple-300 focus:bg-white"
          />
          <p className="text-xs text-slate-500">
            Maksimum 10MB boyutunda PDF yukleyebilirsiniz. Her sozlesme icin yeni dosya yuklenir.
          </p>
        </div>
      </div>

      <section className="rounded-3xl border border-purple-100 bg-purple-50/60 px-4 py-4 text-xs text-slate-600 shadow shadow-purple-100/60">
        <h3 className="text-sm font-semibold text-purple-900">Imza konumu</h3>
        <p className="mt-1">
          Koordinatlar PDF noktasina (pt) gore belirlenir. 1 pt ? 0.3528 mm. Y degeri sayfanin ustunden olculmelidir.
        </p>
        <div className="mt-4 grid gap-4 md:grid-cols-5">
          <label className="space-y-1">
            <span className="block text-[11px] font-semibold uppercase tracking-wide text-purple-500">
              Sayfa
            </span>
            <input
              type="number"
              name="signature_page"
              min={0}
              defaultValue={0}
              required
              className="w-full rounded-2xl border border-purple-100 bg-white px-3 py-2 text-sm outline-none transition focus:border-purple-300"
            />
          </label>
          <label className="space-y-1">
            <span className="block text-[11px] font-semibold uppercase tracking-wide text-purple-500">
              X (pt)
            </span>
            <input
              type="number"
              step="0.1"
              name="signature_x"
              required
              className="w-full rounded-2xl border border-purple-100 bg-white px-3 py-2 text-sm outline-none transition focus:border-purple-300"
            />
          </label>
          <label className="space-y-1">
            <span className="block text-[11px] font-semibold uppercase tracking-wide text-purple-500">
              Y (ustten, pt)
            </span>
            <input
              type="number"
              step="0.1"
              name="signature_y_from_top"
              required
              className="w-full rounded-2xl border border-purple-100 bg-white px-3 py-2 text-sm outline-none transition focus:border-purple-300"
            />
          </label>
          <label className="space-y-1">
            <span className="block text-[11px] font-semibold uppercase tracking-wide text-purple-500">
              Genislik (pt)
            </span>
            <input
              type="number"
              step="0.1"
              name="signature_width"
              required
              className="w-full rounded-2xl border border-purple-100 bg-white px-3 py-2 text-sm outline-none transition focus:border-purple-300"
            />
          </label>
          <label className="space-y-1">
            <span className="block text-[11px] font-semibold uppercase tracking-wide text-purple-500">
              Yukseklik (pt)
            </span>
            <input
              type="number"
              step="0.1"
              name="signature_height"
              required
              className="w-full rounded-2xl border border-purple-100 bg-white px-3 py-2 text-sm outline-none transition focus:border-purple-300"
            />
          </label>
        </div>
      </section>

      {state?.error ? (
        <p className="rounded-2xl border border-red-200 bg-red-100/70 px-4 py-2 text-xs text-red-700">
          {state.error}
        </p>
      ) : null}
      {state?.success ? (
        <p className="rounded-2xl border border-emerald-200 bg-emerald-100/70 px-4 py-2 text-xs text-emerald-700">
          Sozlesme basariyla kaydedildi.
        </p>
      ) : null}

      <SubmitButton />
    </form>
  )
}
