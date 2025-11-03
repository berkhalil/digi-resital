import Image from 'next/image'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { quickActions } from '@/lib/dashboard/quick-actions'
import { MegsisParcelSearchPanel } from '@/components/dashboard/megsis-parcel-search'
import { createSupabaseServerComponentClient } from '@/lib/supabase/server'

type RegionRecord = {
  id: string
  city: string
  district: string
  neighborhood: string | null
}

type NotificationRecord = {
  id: string
  type: string
  payload: Record<string, unknown> | null
  created_at: string
  read_at: string | null
}

type ReportRecord = {
  id: string
  title: string
  status: string
  created_at: string
  delivered_at: string | null
}

type ProfileSummary = {
  full_name: string | null
  headline: string | null
  role: string | null
  slug: string | null
  expertise_tags: string[] | null
  email: string | null
  phone: string | null
}

export const dynamic = 'force-dynamic'

const formatDate = (value: string | null) => {
  if (!value) return '-'
  return new Date(value).toLocaleString('tr-TR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const resolveRegionTitle = (region: RegionRecord | undefined) => {
  if (!region) return 'Uzmanlık bölgesi kaydet'
  const base = [region.city, region.district].filter(Boolean).join(' / ')
  if (!region.neighborhood) return base
  return `${base} / ${region.neighborhood}`
}

const resolveReportStatus = (report: ReportRecord) => {
  if (report.status === 'delivered' || report.delivered_at) {
    return 'Gönderildi'
  }
  if (report.status === 'draft') {
    return 'Taslak'
  }
  return report.status ?? 'Bekleniyor'
}

const roleLabels: Record<string, string> = {
  admin: 'Yönetici',
  agent: 'Danışman',
}

export default async function DashboardPage() {
  const supabase = await createSupabaseServerComponentClient()
  const sessionResponse = await supabase.auth.getSession()
  const userId = sessionResponse.data.session?.user.id

  if (!userId) {
    redirect('/login')
  }

  const [profileResponse, regionsResponse, notificationsResponse, reportsResponse, contactsCountResponse, listingsCountResponse] =
    await Promise.all([
      supabase
        .from('profiles')
        .select(
          'full_name, headline, role, slug, expertise_tags, email, phone'
        )
        .eq('id', userId)
        .maybeSingle<ProfileSummary>(),
      supabase
        .from('regions')
        .select('id, city, district, neighborhood')
        .eq('profile_id', userId)
        .order('created_at', { ascending: true })
        .returns<RegionRecord[]>(),
      supabase
        .from('notifications')
        .select('id, type, payload, created_at, read_at')
        .eq('profile_id', userId)
        .order('created_at', { ascending: false })
        .limit(3)
        .returns<NotificationRecord[]>(),
      supabase
        .from('reports')
        .select('id, title, status, created_at, delivered_at')
        .eq('profile_id', userId)
        .order('created_at', { ascending: false })
        .limit(2)
        .returns<ReportRecord[]>(),
      supabase
        .from('contacts')
        .select('id', { count: 'exact', head: true })
        .eq('profile_id', userId),
      supabase
        .from('listings_external')
        .select('id', { count: 'exact', head: true })
        .eq('profile_id', userId),
    ])

  const profile = profileResponse.data ?? null
  const regions = regionsResponse.data ?? []
  const notifications = notificationsResponse.data ?? []
  const reports = reportsResponse.data ?? []

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-[34px] border border-purple-700/40 bg-gradient-to-br from-[#1a033c] via-[#250c53] to-[#040024] p-6 text-white shadow-[0_10px_40px_rgba(36,0,70,0.45)]">
        <MegsisParcelSearchPanel />
      </section>

      <section>
        <div className="grid gap-4 sm:grid-cols-2">
          {quickActions.map((action) => (
            <Link
              key={action.label}
              href={action.href}
              className={`group relative overflow-hidden rounded-[22px] border border-white/10 bg-gradient-to-br ${action.gradient} p-4 text-white shadow-[0_10px_30px_rgba(99,37,151,0.35)] transition hover:scale-[1.01]`}
            >
              <div className="absolute -right-16 -top-16 h-40 w-40 rounded-full bg-white/20 blur-2xl transition group-hover:opacity-70" />
              <div className="relative flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15">
                  <Image
                    src={action.icon}
                    alt={`${action.label} ikonu`}
                    width={28}
                    height={28}
                    className="h-7 w-7"
                  />
                </div>
                <div>
                  <p className="text-lg font-semibold">{action.label}</p>
                  <p className="text-xs text-white/70">{action.description}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
        <Link
          href="/kesfet"
          className="mt-4 inline-flex w-full items-center justify-between rounded-[26px] bg-gradient-to-r from-[#ffd000] via-[#ffae00] to-[#ff6200] px-5 py-4 text-lg font-semibold text-purple-950 shadow-[0_12px_30px_rgba(255,170,0,0.32)] transition hover:scale-[1.005]"
        >
          <span>Uzmanlık Bölgem</span>
          <span className="text-3xl">🧭</span>
        </Link>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-3xl border border-purple-100/20 bg-white/80 p-6 text-purple-950 shadow-lg shadow-purple-200/40 backdrop-blur">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold text-purple-950">Son Raporlar</h2>
              <p className="text-sm text-purple-500">
                Oluşturduğun fiyat analizi raporları
              </p>
            </div>
            <Link
              href="/raporlar"
              className="rounded-full border border-purple-200 px-3 py-1 text-xs font-semibold text-purple-600 transition hover:bg-purple-50"
            >
              Tümünü gör
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {reports.length > 0 ? (
              reports.map((report) => (
                <article
                  key={report.id}
                  className="rounded-2xl border border-purple-100 bg-white/70 px-4 py-3 shadow-sm shadow-purple-200/40"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-purple-900">
                        {report.title}
                      </p>
                      <p className="text-xs text-purple-400">
                        {formatDate(report.created_at)}
                      </p>
                    </div>
                    <span className="rounded-full border border-purple-200 bg-purple-50 px-3 py-1 text-xs font-semibold text-purple-600">
                      {resolveReportStatus(report)}
                    </span>
                  </div>
                </article>
              ))
            ) : (
              <p className="rounded-2xl border border-dashed border-purple-200 px-4 py-6 text-center text-sm text-purple-400">
                Henüz rapor oluşturmadın. Keşfet sayfasından ilan seç ve fiyat analizi başlat.
              </p>
            )}
          </div>
        </div>
        <div className="rounded-3xl border border-purple-100/30 bg-gradient-to-br from-[#210745] via-[#2c1261] to-[#110027] p-6 text-white shadow-lg shadow-purple-900/40">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold">Bildirimler</h2>
              <p className="text-sm text-white/70">
                Yeni ilan, rapor ve rehber güncelleme mesajları
              </p>
            </div>
            <Link
              href="/profil#bildirimler"
              className="rounded-full border border-white/30 px-3 py-1 text-xs font-semibold text-white/80 transition hover:bg-white/10"
            >
              Yönet
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {notifications.length > 0 ? (
              notifications.map((notification) => (
                <article
                  key={notification.id}
                  className="rounded-2xl border border-white/10 bg-white/10 px-4 py-3 shadow-inner shadow-black/30 backdrop-blur"
                >
                  <div className="flex items-center justify-between gap-3 text-xs text-white/70">
                    <span>{formatDate(notification.created_at)}</span>
                    {notification.read_at ? (
                      <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 font-semibold text-emerald-200">
                        okundu
                      </span>
                    ) : (
                      <span className="rounded-full bg-amber-400/30 px-2 py-0.5 font-semibold text-amber-100">
                        yeni
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-sm font-semibold text-white">
                    {(notification.payload?.title as string | undefined) ?? notification.type}
                  </p>
                  <p className="text-xs text-white/70">
                    {(notification.payload?.message as string | undefined) ?? 'Güncel durum bilgisi mevcut.'}
                  </p>
                </article>
              ))
            ) : (
              <p className="rounded-2xl border border-dashed border-white/30 px-4 py-6 text-center text-sm text-white/70">
                Henüz bildirim yok. Scraper yeni ilan bulduğunda ve raporlar hazırlandığında burada görünecek.
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}





























