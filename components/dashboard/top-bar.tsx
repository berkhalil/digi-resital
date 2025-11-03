import { signOutAction } from '@/app/actions'

type TopBarProps = {
  fullName: string
  role: string
}

const roleLabels: Record<string, string> = {
  admin: 'Yönetici',
  agent: 'Danışman',
}

export default function TopBar({ fullName, role }: TopBarProps) {
  return (
    <header className="flex items-center justify-between border-b border-purple-100 bg-white/80 px-6 py-5 backdrop-blur lg:px-10">
      <div>
        <p className="text-xs uppercase tracking-[0.3em] text-purple-400">
          Hoş geldiniz
        </p>
        <h1 className="text-xl font-semibold text-purple-950">
          {fullName}{' '}
          <span className="text-sm font-normal text-purple-500">
            ({roleLabels[role] ?? 'Kullanıcı'})
          </span>
        </h1>
      </div>
      <form action={signOutAction}>
        <button
          type="submit"
          className="rounded-full border border-purple-200 bg-gradient-to-r from-purple-600 to-amber-500 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-purple-300/40 transition hover:opacity-90"
        >
          Çıkış Yap
        </button>
      </form>
    </header>
  )
}

