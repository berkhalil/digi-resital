import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createSupabaseServerComponentClient } from '@/lib/supabase/server'
import {
  generateReportAction,
  generateReportPdfAction,
} from '@/app/actions'

type RegionRecord = {
  id: string
  city: string
  district: string
  neighborhood: string | null
}

type ListingRecord = {
  id: string
  title: string | null
  price: number | null
  currency: string | null
  url: string | null
  fetched_at?: string | null
}

type ReportRecord = {
  id: string
  title: string
  status: string
  summary: string | null
  region_id: string | null
  external_listing_id: string | null
  manual_listing_id: string | null
  pdf_path: string | null
  created_at: string
  delivered_at: string | null
}

const formatDate = (value: string | null) => {
  if (!value) return '-'
  return new Date(value).toLocaleString('tr-TR')
}

export const dynamic = 'force-dynamic'

export default async function ReportsPage() {
  const supabase = await createSupabaseServerComponentClient()
  const sessionResponse = await supabase.auth.getSession()
  const userId = sessionResponse.data.session?.user.id

  if (!userId) {
    redirect('/login')
  }

  const [regionsResponse, externalListingsResponse, manualListingsResponse, reportsResponse] =
    await Promise.all([
      supabase
        .from('regions')
        .select('id, city, district, neighborhood')
        .eq('profile_id', userId)
        .order('created_at', { ascending: true })
        .returns<RegionRecord[]>(),
      supabase
        .from('listings_external')
        .select('id, title, price, currency, url, fetched_at')
        .eq('profile_id', userId)
        .order('fetched_at', { ascending: false })
        .limit(10)
        .returns<ListingRecord[]>(),
      supabase
        .from('listings_manual')
        .select('id, title, price, currency, url, created_at')
        .eq('profile_id', userId)
        .order('created_at', { ascending: false })
        .limit(10)
        .returns<ListingRecord[]>(),
      supabase
        .from('reports')
        .select('id, title, status, summary, region_id, external_listing_id, manual_listing_id, pdf_path, created_at, delivered_at')
        .eq('profile_id', userId)
        .order('created_at', { ascending: false })
        .limit(20)
        .returns<ReportRecord[]>(),
    ])

  const regions = regionsResponse.data ?? []
  const externalListings = externalListingsResponse.data ?? []
  const manualListings = manualListingsResponse.data ?? []
  const reports = reportsResponse.data ?? []

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-purple-100/30 bg-white/80 p-6 text-purple-900 shadow-lg shadow-purple-200/40 backdrop-blur">
        <header className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.4em] text-purple-400">
              Rapor Sihirbazi
            </p>
            <h1 className="text-2xl font-semibold text-purple-950">
              Marka renklerinde PDF fiyat analizi olustur
            </h1>
            <p className="text-sm text-purple-500">
              Rehberden veya scraper kaynakli ilanlari secip emsal verileri ekleyin.
            </p>
          </div>
          <Link
            href="/kesfet"
            className="rounded-full border border-purple-200 px-4 py-2 text-sm font-semibold text-purple-700 transition hover:bg-purple-50"
          >
            Keşfet ekranına dön
          </Link>
        </header>

        <form
          action={generateReportAction}
          className="mt-6 grid gap-4 rounded-3xl border border-purple-200 bg-white/70 p-4 shadow-inner shadow-purple-200/40"
        >
          <div className="grid gap-3 md:grid-cols-2">
            <div className="flex flex-col gap-2">
              <label className="text-xs font-semibold uppercase tracking-[0.2em] text-purple-500">
                Rapor Basligi
              </label>
              <input
                name="title"
                required
                placeholder="Orn: Kadikoy Moda - 2+1 Emsal Analizi"
                className="rounded-xl border border-purple-200 px-3 py-2 text-sm text-purple-900 focus:border-purple-500 focus:outline-none"
              />
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-xs font-semibold uppercase tracking-[0.2em] text-purple-500">
                Uzmanlik Bolgesi
              </label>
              <select
                name="region_id"
                defaultValue=""
                className="rounded-xl border border-purple-200 px-3 py-2 text-sm text-purple-900 focus:border-purple-500 focus:outline-none"
              >
                <option value="">Bolge sec (opsiyonel)</option>
                {regions.map((region) => (
                  <option key={region.id} value={region.id}>
                    {region.city} / {region.district}{' '}
                    {region.neighborhood ? `/ ${region.neighborhood}` : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <div className="flex flex-col gap-2">
              <label className="text-xs font-semibold uppercase tracking-[0.2em] text-purple-500">
                Scraper Kaydi
              </label>
              <select
                name="external_listing_id"
                defaultValue=""
                className="rounded-xl border border-purple-200 px-3 py-2 text-sm text-purple-900 focus:border-purple-500 focus:outline-none"
              >
                <option value="">Harici ilan sec (opsiyonel)</option>
                {externalListings.map((listing) => (
                  <option key={listing.id} value={listing.id}>
                    {listing.title ?? 'Baslik yok'} /{' '}
                    {listing.price
                      ? `${listing.price.toLocaleString('tr-TR')} ${listing.currency ?? 'TRY'}`
                      : 'Fiyat yok'}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-xs font-semibold uppercase tracking-[0.2em] text-purple-500">
                Rehber Kaydi
              </label>
              <select
                name="manual_listing_id"
                defaultValue=""
                className="rounded-xl border border-purple-200 px-3 py-2 text-sm text-purple-900 focus:border-purple-500 focus:outline-none"
              >
                <option value="">Manuel ilan sec (opsiyonel)</option>
                {manualListings.map((listing) => (
                  <option key={listing.id} value={listing.id}>
                    {listing.title ?? 'Baslik yok'} /{' '}
                    {listing.price
                      ? `${listing.price.toLocaleString('tr-TR')} ${listing.currency ?? 'TRY'}`
                      : 'Fiyat yok'}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-xs font-semibold uppercase tracking-[0.2em] text-purple-500">
              Ozet / Notlar
            </label>
            <textarea
              name="summary"
              rows={4}
              placeholder="Musterine gondermek istedigin ana ciktilari burada topla..."
              className="rounded-xl border border-purple-200 px-3 py-2 text-sm text-purple-900 focus:border-purple-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-xs font-semibold uppercase tracking-[0.2em] text-purple-500">
              Emsal JSON (opsiyonel)
            </label>
            <textarea
              name="comparables"
              rows={4}
              placeholder='[{"title":"Moda 2+1","price":"15.500.000","address":"Moda Cad.","url":"https://"}]'
              className="rounded-xl border border-purple-200 px-3 py-2 text-xs font-mono text-purple-900 focus:border-purple-500 focus:outline-none"
            />
            <p className="text-[11px] text-purple-400">
              Scraper mikro servisi JSON urettiginde bu kutuya yapistirip rapora dahil edebilirsin.
            </p>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="rounded-[18px] bg-gradient-to-r from-[#6c1dff] to-[#b517ff] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-purple-500/40 transition hover:scale-[1.02]"
            >
              Rapor Taslagi Olustur
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-3xl border border-purple-100/20 bg-gradient-to-br from-[#210745] via-[#2c1261] to-[#110027] p-6 text-white shadow-lg shadow-purple-900/30">
        <header className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-xl font-semibold">Rapor Arsivi</h2>
            <p className="text-sm text-white/70">
              Olusturdugun raporlar ve PDF ciktilari.
            </p>
          </div>
        </header>

        <div className="mt-4 space-y-3">
          {reports.length > 0 ? (
            reports.map((report) => (
              <article
                key={report.id}
                className="rounded-2xl border border-white/10 bg-white/10 px-4 py-3 backdrop-blur"
              >
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div>
                    <p className="text-lg font-semibold text-white">
                      {report.title}
                    </p>
                    <p className="text-xs text-white/70">
                      Olusturma: {formatDate(report.created_at)} | Durum: {report.status}
                    </p>
                    {report.summary ? (
                      <p className="mt-2 text-xs text-white/70 line-clamp-2">
                        {report.summary}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <form action={generateReportPdfAction}>
                      <input type="hidden" name="report_id" value={report.id} />
                      <button
                        type="submit"
                        className="rounded-full border border-white/20 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/15"
                      >
                        PDF Olustur
                      </button>
                    </form>
                    {report.pdf_path ? (
                      <Link
                        href={`/api/reports/download?id=${report.id}`}
                        className="rounded-full bg-gradient-to-r from-[#ffd000] to-[#ff6200] px-4 py-2 text-xs font-semibold text-purple-950 shadow-lg shadow-amber-500/40 transition hover:scale-[1.04]"
                      >
                        PDF Indir
                      </Link>
                    ) : null}
                  </div>
                </div>
              </article>
            ))
          ) : (
            <p className="rounded-2xl border border-dashed border-white/30 px-4 py-6 text-center text-sm text-white/70">
              Henuz rapor yok. Ustteki formu kullanarak ilk raporunu olustur.
            </p>
          )}
        </div>
      </section>
    </div>
  )
}

