'use client'

import { useActionState } from 'react'
import { useFormStatus } from 'react-dom'
import type { ActionResult } from '@/app/actions'

type LoginFormProps = {
  onSubmit: (
    prevState: ActionResult,
    formData: FormData
  ) => Promise<ActionResult>
}

const initialState: ActionResult = {}

const SubmitButton = () => {
  const { pending } = useFormStatus()

  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex w-full items-center justify-center rounded-xl bg-gradient-to-r from-purple-500 via-purple-600 to-amber-400 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-purple-900/40 transition hover:opacity-90 disabled:opacity-50"
    >
      {pending ? 'Oturum açılıyor...' : 'Giriş yap'}
    </button>
  )
}

export default function LoginForm({ onSubmit }: LoginFormProps) {
  const [state, formAction] = useActionState(onSubmit, initialState)

  return (
    <form action={formAction} className="space-y-5 text-white">
      <div className="space-y-2">
        <label htmlFor="email" className="text-sm font-medium text-white/80">
          E-posta
        </label>
        <input
          id="email"
          name="email"
          type="email"
          placeholder="ornek@resitalemlak.com"
          required
          className="w-full rounded-xl border border-white/10 bg-white/10 px-4 py-3 text-sm text-white placeholder-white/50 outline-none ring-2 ring-transparent transition focus:border-white/20 focus:ring-amber-500/40"
        />
      </div>
      <div className="space-y-2">
        <label htmlFor="password" className="text-sm font-medium text-white/80">
          Şifre
        </label>
        <input
          id="password"
          name="password"
          type="password"
          placeholder="********"
          required
          className="w-full rounded-xl border border-white/10 bg-white/10 px-4 py-3 text-sm text-white placeholder-white/50 outline-none ring-2 ring-transparent transition focus:border-white/20 focus:ring-amber-500/40"
        />
      </div>

      {state?.error ? (
        <p className="rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-100">
          {state.error}
        </p>
      ) : null}

      <SubmitButton />
    </form>
  )
}
