'use client'

import { useEffect, useMemo, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import clsx from 'clsx'
import { signOutAction } from '@/app/actions'
import { getDashboardNavItems } from '@/lib/navigation/dashboard-nav'

type MobileNavProps = {
  role: 'admin' | 'agent' | string
  fullName?: string
  email?: string
}

const roleLabels: Record<string, string> = {
  admin: 'Yonetici',
  agent: 'Danisman',
}

const HamburgerButton = ({
  isOpen,
  toggle,
}: {
  isOpen: boolean
  toggle: () => void
}) => (
  <button
    type="button"
    onClick={toggle}
    className="relative flex h-10 w-10 items-center justify-center rounded-full border border-purple-200 bg-white shadow shadow-purple-100 transition hover:border-purple-400 focus:outline-none focus:ring-2 focus:ring-purple-400/40"
    aria-label="Menuyu ac"
    aria-expanded={isOpen}
  >
    <span
      className={clsx(
        'absolute h-0.5 w-6 rounded-full bg-purple-600 transition-transform duration-200 ease-in-out',
        isOpen ? 'translate-y-0 rotate-45' : '-translate-y-2'
      )}
    />
    <span
      className={clsx(
        'absolute h-0.5 w-6 rounded-full bg-purple-600 transition-opacity duration-200 ease-in-out',
        isOpen ? 'opacity-0' : 'opacity-100'
      )}
    />
    <span
      className={clsx(
        'absolute h-0.5 w-6 rounded-full bg-purple-600 transition-transform duration-200 ease-in-out',
        isOpen ? 'translate-y-0 -rotate-45' : 'translate-y-2'
      )}
    />
  </button>
)

export default function MobileNav({ role, fullName, email }: MobileNavProps) {
  const pathname = usePathname()
  const navItems = useMemo(() => getDashboardNavItems(role), [role])
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    setIsOpen(false)
  }, [pathname])

  return (
    <div className="border-b border-purple-100 bg-white/95 px-4 py-3 shadow-sm lg:hidden">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[10px] uppercase tracking-[0.3em] text-purple-400">
            Menu
          </p>
          <h2 className="text-sm font-semibold text-purple-950">Navigasyon</h2>
        </div>
        <HamburgerButton
          isOpen={isOpen}
          toggle={() => setIsOpen((previous) => !previous)}
        />
      </div>

      <div
        className={clsx(
          'fixed inset-y-0 right-0 z-40 w-3/4 max-w-xs transform border-l border-purple-100 bg-white shadow-2xl transition-transform duration-300 ease-in-out',
          isOpen ? 'translate-x-0' : 'translate-x-full'
        )}
      >
        <div className="flex h-full flex-col gap-6 p-6">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase text-purple-500">
                Menuler
              </p>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="rounded-full border border-purple-200 px-3 py-1 text-xs font-semibold text-purple-600 transition hover:bg-purple-50"
              >
                Kapat
              </button>
            </div>
            <div className="rounded-2xl border border-purple-100 bg-purple-50 px-4 py-3 text-sm text-purple-800 shadow-sm shadow-purple-200/40">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-purple-500">
                Kullanici
              </p>
              <p className="mt-1 font-semibold text-purple-900">
                {fullName ?? email ?? 'Danisman'}
              </p>
              <p className="text-xs text-purple-500">
                {roleLabels[role] ?? 'Danisman'}
              </p>
            </div>
          </div>

          <nav className="flex flex-1 flex-col gap-2">
            {navItems.map((item) => {
              const isActive =
                item.href === '/'
                  ? pathname === '/'
                  : pathname.startsWith(item.href)

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={clsx(
                    'flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm font-semibold transition',
                    isActive
                      ? 'border-purple-600 bg-purple-50 text-purple-700 shadow-inner'
                      : 'border-purple-100 text-purple-700 hover:border-purple-300 hover:bg-purple-50'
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

          <form action={signOutAction}>
            <button
              type="submit"
              className="flex w-full items-center justify-center rounded-2xl border border-purple-200 bg-gradient-to-r from-purple-600 to-amber-500 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-purple-300/40 transition hover:opacity-90"
            >
              Cikis Yap
            </button>
          </form>
        </div>
      </div>

      {isOpen ? (
        <div
          className="fixed inset-0 z-30 bg-slate-900/20 backdrop-blur-sm transition-opacity"
          aria-hidden="true"
          onClick={() => setIsOpen(false)}
        />
      ) : null}
    </div>
  )
}
