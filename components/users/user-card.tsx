'use client'

import { useState } from 'react'
import { useFormStatus } from 'react-dom'
import { deleteUserAction, updateUserAction } from '@/app/actions'

type UserCardProps = {
  user: {
    id: string
    email: string | null
    full_name: string | null
    role: string | null
    created_at: string | null
  }
}

const UpdateButton = () => {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex items-center justify-center rounded-full bg-purple-600 px-4 py-1.5 text-xs font-semibold text-white shadow shadow-purple-300/50 transition hover:bg-purple-700 disabled:opacity-60"
    >
      {pending ? 'Kaydediliyor...' : 'Degisiklikleri kaydet'}
    </button>
  )
}

const DeleteButton = () => {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex items-center justify-center rounded-full bg-red-100 px-4 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-200 disabled:opacity-60"
    >
      {pending ? 'Siliniyor...' : 'Sil'}
    </button>
  )
}

export function UserCard({ user }: UserCardProps) {
  const [isEditing, setIsEditing] = useState(false)

  const createdAtText = user.created_at
    ? new Date(user.created_at).toLocaleString('tr-TR')
    : '-'

  return (
    <article className="rounded-3xl border border-purple-100 bg-white p-5 shadow-lg shadow-purple-100/60">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h3 className="text-base font-semibold text-purple-950">
            {user.full_name ?? 'Isimsiz kullanici'}
          </h3>
          <p className="text-xs text-slate-500">
            {user.email ?? 'E-posta tanimsiz'}
          </p>
          <p className="text-xs text-slate-400">Olusturma: {createdAtText}</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center rounded-full bg-purple-50 px-3 py-1 text-xs font-semibold text-purple-600">
            Rol: {user.role === 'admin' ? 'Yonetici' : 'Danisman'}
          </span>
          <button
            type="button"
            onClick={() => setIsEditing((previous) => !previous)}
            className="inline-flex items-center rounded-full border border-purple-200 px-4 py-1.5 text-xs font-semibold text-purple-700 transition hover:bg-purple-50"
          >
            {isEditing ? 'Vazgec' : 'Kullaniciyi duzenle'}
          </button>
        </div>
      </div>

      {isEditing ? (
        <div className="mt-4 space-y-3 rounded-2xl border border-purple-100 bg-purple-50/60 p-4">
          <form action={updateUserAction} className="space-y-3">
            <input type="hidden" name="user_id" value={user.id} />
            <div className="grid gap-3 md:grid-cols-2">
              <label className="flex flex-col gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-purple-500">
                Ad Soyad
                <input
                  name="full_name"
                  defaultValue={user.full_name ?? ''}
                  placeholder="Ad soyad"
                  className="rounded-2xl border border-purple-200 bg-white px-3 py-2 text-sm text-purple-900 outline-none transition focus:border-purple-400"
                />
              </label>
              <label className="flex flex-col gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-purple-500">
                Rol
                <select
                  name="role"
                  defaultValue={user.role ?? 'agent'}
                  className="rounded-2xl border border-purple-200 bg-white px-3 py-2 text-sm text-purple-900 outline-none transition focus:border-purple-400"
                >
                  <option value="agent">Danisman</option>
                  <option value="admin">Yonetici</option>
                </select>
              </label>
            </div>
            <UpdateButton />
          </form>
          <form action={deleteUserAction}>
            <input type="hidden" name="user_id" value={user.id} />
            <DeleteButton />
          </form>
        </div>
      ) : null}
    </article>
  )
}
