export type DashboardNavItem = {
  href: string
  label: string
  icon: string
}

const baseNavItems: DashboardNavItem[] = [
  { href: '/', label: 'Ana Sayfa', icon: '/icons/home.svg' },
  { href: '/kesfet', label: 'Keşfet', icon: '/icons/compass.svg' },
  { href: '/raporlar', label: 'Raporlar', icon: '/icons/chart.svg' },
  { href: '/araclar', label: 'Araçlar', icon: '/icons/toolbox.svg' },
  { href: '/profil', label: 'Profil', icon: '/icons/user.svg' },
  { href: '/rehberim', label: 'Rehberim', icon: '/icons/book.svg' },
  { href: '/documents', label: 'Sözleşmeler', icon: '/icons/document.svg' },
  { href: '/customers', label: 'Müşteriler', icon: '/icons/users.svg' },
]

const adminNavItems: DashboardNavItem[] = [
  { href: '/kullanicilar', label: 'Kullanıcılar', icon: '/icons/user-cog.svg' },
  { href: '/settings', label: 'Ayarlar', icon: '/icons/settings.svg' },
]

export const getDashboardNavItems = (role: string): DashboardNavItem[] => {
  if (role === 'admin') {
    return [...baseNavItems, ...adminNavItems]
  }

  return baseNavItems
}
