'use client'

import Image from 'next/image'
import logo from '@/public/resital-pozitif-gayrimenkul-logo.png'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import clsx from 'clsx'
import { signOutAction } from '@/app/actions'
import { getDashboardNavItems } from '@/lib/navigation/dashboard-nav'

type SidebarProps = {
  role: 'admin' | 'agent' | string
  fullName?: string
  email?: string
}

const roleLabels: Record<string, string> = {
  admin: 'Yonetici',
  agent: 'Danisman',
}

export default function Sidebar({ role, fullName, email }: SidebarProps) {
  const pathname = usePathname()
  const currentYear = new Date().getFullYear()
  const navItems = getDashboardNavItems(role)

  return (
    <aside className="hidden w-72 flex-col border-r border-purple-100 bg-gradient-to-b from-white via-white to-purple-50/40 px-6 py-8 text-sm font-medium text-purple-950 shadow-lg shadow-purple-100/40 lg:flex">
      <div className="mb-8 space-y-4">
        <Image
          src={logo}
          alt="Resital Pozitif Gayrimenkul"
          width={180}
          height={60}
          priority
          className="object-contain"
        />
        <div className="rounded-2xl border border-purple-100 bg-purple-50 px-4 py-3 text-sm text-purple-800 shadow-sm shadow-purple-200/40">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-purple-500">
            Kullanici
          </p>
          <p className="mt-1 text-base font-semibold text-purple-900">
            {fullName ?? email ?? 'Danisman'}
          </p>
          <p className="text-xs text-purple-500">
            {roleLabels[role] ?? 'Danisman'}
          </p>
        </div>
      </div>

      <nav className="flex flex-1 flex-col gap-1">
        {navItems.map((item) => {
          const isActive =
            item.href === '/' ? pathname === '/' : pathname.startsWith(item.href)

          return (
            <Link
              key={item.href}
              href={item.href}
              className={clsx(
                'flex items-center gap-3 rounded-xl px-4 py-3 transition-all',
                isActive
                  ? 'bg-purple-600 text-white shadow-lg shadow-purple-300/50'
                  : 'text-purple-700 hover:bg-purple-100 hover:text-purple-900'
              )}
            >
              <Image
                src={item.icon}
                alt={`${item.label} ikonu`}
                width={20}
                height={20}
                className="h-5 w-5"
              />
              {item.label}
            </Link>
          )
        })}
      </nav>

      <form action={signOutAction} className="mt-6">
        <button
          type="submit"
          className="flex w-full items-center justify-center rounded-xl border border-purple-200 bg-gradient-to-r from-purple-600 to-amber-500 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-purple-300/40 transition hover:opacity-90"
        >
          Cikis Yap
        </button>
      </form>

      <p className="mt-6 text-xs text-purple-500/80">
        Copyright {currentYear} Resital Pozitif Gayrimenkul - Guvenli dijital imza platformu
      </p>
    </aside>
  )
}

