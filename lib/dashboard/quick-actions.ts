export type QuickAction = {
  label: string
  href: string
  gradient: string
  icon: string
  description: string
}

export const quickActions: QuickAction[] = [
  {
    label: 'QR Kod',
    href: '/profil#qr',
    gradient: 'from-[#6c1dff] to-[#b517ff]',
    icon: '/icons/qr.svg',
    description: 'Bio sayfan için paylaşılabilir kod',
  },
  {
    label: 'Sözleşme Yap',
    href: '/documents',
    gradient: 'from-[#ffbf3f] to-[#ff7a00]',
    icon: '/icons/document.svg',
    description: 'Sözleşmeler sayfasına giderek yeni sözleşme oluştur',
  },
  {
    label: 'Birine Gönder',
    href: '/profil#share',
    gradient: 'from-[#1260ff] to-[#4bc9ff]',
    icon: '/icons/send.svg',
    description: 'Bio linkini saniyeler içinde ilet',
  },
  {
    label: 'Link',
    href: '/profil#public-link',
    gradient: 'from-[#ff4bd8] to-[#ff6f6f]',
    icon: '/icons/link.svg',
    description: 'Profil adresini müşterilerinle paylaş',
  },
  {
    label: 'Rehberim',
    href: '/rehberim',
    gradient: 'from-[#fcca3f] to-[#f08b1e]',
    icon: '/icons/book.svg',
    description: 'VCard rehber yükle ve yönet',
  },
]
