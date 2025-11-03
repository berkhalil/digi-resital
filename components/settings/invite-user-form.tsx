'use client'

import { useActionState } from 'react'
import { useFormStatus } from 'react-dom'
import {
  inviteUserAction,
  type ActionResult,
} from '@/app/actions'

const initialState: ActionResult = {}

const SubmitButton = () => {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex items-center justify-center rounded-full bg-purple-600 px-5 py-2.5 text-sm font-semibold text-white shadow shadow-purple-200/60 transition hover:bg-purple-700 disabled:opacity-60"
    >
      {pending ? 'Kullanıcı ekleniyor…' : 'Kullanıcı ekle'}
    </button>
  )
}

export default function InviteUserForm() {
  const [state, formAction] = useActionState(inviteUserAction, initialState)

  return (
    <form action={formAction} className="grid gap-5 text-sm lg:grid-cols-2">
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
          required
          placeholder="danisman@resitalemlak.com"
          className="w-full rounded-2xl border border-purple-100 bg-purple-50 px-4 py-3 outline-none transition focus:border-purple-300 focus:bg-white"
        />
      </div>
      <div className="space-y-2">
        <label
          htmlFor="full_name"
          className="text-xs font-semibold uppercase tracking-wide text-purple-500"
        >
          Ad Soyad
        </label>
        <input
          id="full_name"
          name="full_name"
          placeholder="Danışman Adı"
          className="w-full rounded-2xl border border-purple-100 bg-purple-50 px-4 py-3 outline-none transition focus:border-purple-300 focus:bg-white"
        />
      </div>
      <div className="space-y-2">
        <label
          htmlFor="role"
          className="text-xs font-semibold uppercase tracking-wide text-purple-500"
        >
          Rol
        </label>
        <select
          id="role"
          name="role"
          defaultValue="agent"
          className="w-full rounded-2xl border border-purple-100 bg-purple-50 px-4 py-3 outline-none transition focus:border-purple-300 focus:bg-white"
        >
          <option value="agent">Danışman</option>
          <option value="admin">Yönetici</option>
        </select>
      </div>
      <div className="space-y-2">
        <label
          htmlFor="password"
          className="text-xs font-semibold uppercase tracking-wide text-purple-500"
        >
          Geçici şifre
        </label>
        <input
          id="password"
          name="password"
          type="text"
          required
          placeholder="Geçici şifre belirleyin"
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
          Kullanıcı eklendi ve profili oluşturuldu.
        </p>
      ) : null}

      <div className="lg:col-span-2">
        <SubmitButton />
      </div>
    </form>
  )
}
