"use client"

import {
  useActionState,
  useState,
  useCallback,
  useEffect,
  FormEvent,
} from "react"
import { useFormStatus } from "react-dom"
import {
  completeSignatureAction,
  type ActionResult,
} from "@/app/actions"
import SignaturePad from "./signature-pad"

const initialState: ActionResult = {}

type SignFormProps = {
  token: string
  documentTitle: string
  customerName?: string
  signedUrl?: string | null
}

const SubmitButton = () => {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex items-center justify-center rounded-full bg-purple-600 px-6 py-2.5 text-sm font-semibold text-white shadow shadow-purple-200/60 transition hover:bg-purple-700 disabled:opacity-60"
    >
      {pending ? "Belge imzalanıyor..." : "İmzayı tamamla"}
    </button>
  )
}

export default function SignForm({
  token,
  documentTitle,
  customerName,
  signedUrl,
}: SignFormProps) {
  const [signature, setSignature] = useState<string | null>(null)
  const [localError, setLocalError] = useState<string | null>(null)
  const [location, setLocation] = useState<{
    latitude: number
    longitude: number
  } | null>(null)
  const [locationPending, setLocationPending] = useState(true)
  const [state, formAction] = useActionState(
    completeSignatureAction,
    initialState
  )

  const handleSignatureChange = useCallback((value: string | null) => {
    setSignature(value)
  }, [])

  useEffect(() => {
    if (!("geolocation" in navigator)) {
      setLocalError(
        "Cihazınız konum paylaşımını desteklemiyor. Lütfen farklı bir cihaz kullanın."
      )
      setLocationPending(false)
      return
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        })
        setLocationPending(false)
        setLocalError(null)
      },
      () => {
        setLocalError(
          "Konum izni olmadan imza tamamlanamaz. Tarayıcınızdan konum erişimine izin verin ve sayfayı yenileyin."
        )
        setLocationPending(false)
      },
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }, [])

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    if (!location) {
      event.preventDefault()
      setLocalError(
        "Konum alınamadı. Lütfen tarayıcı ayarlarından konum erişimine izin verin ve sayfayı yenileyin."
      )
      return
    }

    if (!signature) {
      event.preventDefault()
      setLocalError("İmza alanı boş bırakılamaz.")
      return
    }

    setLocalError(null)
  }

  const serverError = state?.error ?? null
  const combinedError = localError ?? serverError
  const success = Boolean(state?.success)

  return (
    <form
      action={formAction}
      onSubmit={handleSubmit}
      className="space-y-6 text-sm"
    >
      <input type="hidden" name="token" value={token} />
      <input type="hidden" name="signature_data" value={signature ?? ""} />
      <input
        type="hidden"
        name="latitude"
        value={location ? String(location.latitude) : ""}
      />
      <input
        type="hidden"
        name="longitude"
        value={location ? String(location.longitude) : ""}
      />

      <div className="rounded-3xl border border-purple-100 bg-white p-6 shadow shadow-purple-100/60">
        <h3 className="text-lg font-semibold text-purple-950">Belge bilgileri</h3>
        <p className="mt-2 text-sm text-slate-600">
          Aşağıdaki bilgileri kontrol ederek imzalama adımına geçin.
        </p>
        <dl className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-purple-500">
              Belge
            </dt>
            <dd className="mt-1 text-sm text-purple-900">{documentTitle}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-purple-500">
              Müşteri
            </dt>
            <dd className="mt-1 text-sm text-purple-900">
              {customerName ?? "Belirtilmedi"}
            </dd>
          </div>
        </dl>
        <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-800">
          <p className="font-semibold">Konum izni gereklidir</p>
          <p className="mt-1">
            İmza işlemi yasal gereklilikler nedeniyle konum bilginizi kaydeder. Lütfen tarayıcınızın konum erişimine izin verin.
            {" "}
            {locationPending
              ? "Konum doğrulanıyor..."
              : location
              ? "Konum başarıyla alındı."
              : "Konum alınamadı."}
          </p>
        </div>

        {signedUrl ? (
          <div className="mt-4">
            <div className="rounded-2xl border border-purple-100 bg-purple-50/60 p-4 text-xs text-purple-700">
              <p className="font-semibold">Belge önizleme</p>
              <p className="mt-1">
                İmzalamadan önce belgeyi kontrol etmek için{" "}
                <a
                  href={signedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-purple-600 underline"
                >
                  buraya tıklayın
                </a>
                .
              </p>
            </div>
          </div>
        ) : null}
      </div>

      <div className="rounded-3xl border border-purple-100 bg-white p-6 shadow shadow-purple-100/60">
        <h3 className="text-lg font-semibold text-purple-950">
          İmzayı atan kişi bilgileri
        </h3>
        <div className="mt-4 grid gap-5 md:grid-cols-2">
          <div className="space-y-2">
            <label
              htmlFor="signed_by"
              className="text-xs font-semibold uppercase tracking-wide text-purple-500"
            >
              Ad Soyad
            </label>
            <input
              id="signed_by"
              name="signed_by"
              required
              placeholder="Adınızı ve soyadınızı yazın"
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
              pattern="\d{11}"
              placeholder="11111111111"
              className="w-full rounded-2xl border border-purple-100 bg-purple-50 px-4 py-3 outline-none transition focus:border-purple-300 focus:bg-white"
            />
          </div>
        </div>

        <div className="mt-6 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-purple-500">
            Dijital imzanız
          </p>
          <SignaturePad onChange={handleSignatureChange} />
        </div>
      </div>

      {combinedError ? (
        <p className="rounded-2xl border border-red-200 bg-red-100/70 px-4 py-2 text-xs text-red-700">
          {combinedError}
        </p>
      ) : null}

      {success ? (
        <p className="rounded-2xl border border-emerald-200 bg-emerald-100/70 px-4 py-2 text-xs text-emerald-700">
          İmza başarıyla tamamlandı. Belgeyi kapatabilirsiniz.
        </p>
      ) : null}

      <SubmitButton />
    </form>
  )
}
