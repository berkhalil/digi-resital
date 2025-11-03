import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'
import { createSupabaseServerComponentClient } from '@/lib/supabase/server'
import { createManualListingAction } from '@/app/actions'
import { RegionUpdateForm } from '@/components/kesfet/region-update-form'
import { ScrapeJobForm } from '@/components/kesfet/scrape-job-form'

type RegionRecord = {
  id: string
  city: string
  district: string
  neighborhood: string | null
  created_at: string
}

type ListingRecord = {
  id: string
  title: string | null
  description: string | null
  price: number | null
  currency: string | null
  url: string | null
  fetched_at?: string | null
  published_at?: string | null
  source?: string | null
  metadata?: Record<string, unknown> | null
}

type ContactRecord = {
  id: string
  full_name: string | null
  phone: string | null
  email: string | null
}

type ScrapeJobRecord = {
  id: string
  status: string
  search_params: Record<string, unknown> | null
  scheduled_at: string | null
  finished_at: string | null
  error: string | null
}

const formatDateTime = (value: string | null | undefined) => {
  if (!value) return '-'
  return new Date(value).toLocaleString('tr-TR')
}

export const dynamic = 'force-dynamic'

export default async function DiscoverPage() {
  const supabase = await createSupabaseServerComponentClient()
  const sessionResponse = await supabase.auth.getSession()
  const userId = sessionResponse.data.session?.user.id

  if (!userId) {
    redirect('/login')
  }

  const [
    regionsResponse,
    externalListingsResponse,
    manualListingsResponse,
    contactsResponse,
    scrapeJobsResponse,
  ] = await Promise.all([
    supabase
      .from('regions')
      .select('id, city, district, neighborhood, created_at')
      .eq('profile_id', userId)
      .order('created_at', { ascending: true })
      .returns<RegionRecord[]>(),
    supabase
      .from('listings_external')
      .select('id, title, description, price, currency, url, fetched_at, published_at, source, metadata')
      .eq('profile_id', userId)
      .order('fetched_at', { ascending: false })
      .limit(15)
      .returns<ListingRecord[]>(),
    supabase
      .from('listings_manual')
      .select('id, title, description, price, currency, url, created_at')
      .eq('profile_id', userId)
      .order('created_at', { ascending: false })
      .limit(10)
      .returns<ListingRecord[]>(),
    supabase
      .from('contacts')
      .select('id, full_name, phone, email')
      .eq('profile_id', userId)
      .order('full_name', { ascending: true })
      .returns<ContactRecord[]>(),
    supabase
      .from('scrape_jobs')
      .select('id, status, search_params, scheduled_at, finished_at, error')
      .eq('profile_id', userId)
      .order('scheduled_at', { ascending: false })
      .limit(8)
      .returns<ScrapeJobRecord[]>(),
  ])

  const regions = regionsResponse.data ?? []
  const contacts = contactsResponse.data ?? []
  const externalListings = externalListingsResponse.data ?? []
  const manualListings = manualListingsResponse.data ?? []
  const scrapeJobs = scrapeJobsResponse.data ?? []
  const primaryRegion = regions[0]

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-purple-100/40 bg-white/70 p-6 shadow-lg shadow-purple-200/40 backdrop-blur">
        <header className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.4em] text-purple-400">
              Uzmanlik Bolgesi
            </p>
            <h1 className="text-2xl font-semibold text-purple-950">
              Sehir / Ilce / Mahalle hedeflerini tanimla
            </h1>
            <p className="text-sm text-purple-500">
              Harita servisleri ve scraping cron gorevleri bu bilgiyi kullanir.
            </p>
          </div>
          <Link
            href="/rehberim"
            className="rounded-full border border-purple-200 px-4 py-2 text-sm font-semibold text-purple-700 transition hover:bg-purple-50"
          >
            Rehberden bilgi cek
          </Link>
        </header>

        <RegionUpdateForm
          regionId={primaryRegion?.id}
          initialValues={{
            city: primaryRegion?.city,
            district: primaryRegion?.district,
            neighborhood: primaryRegion?.neighborhood,
          }}
        />

        <div className="mt-6 rounded-2xl border border-dashed border-purple-200 bg-purple-50/40 p-4">
          {regions.length > 0 ? (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {regions.map((region) => (
                <li
                  key={region.id}
                  className="rounded-2xl border border-purple-200 bg-white px-4 py-3 text-sm text-purple-800 shadow-sm shadow-purple-200/50"
                >
                  <p className="font-semibold">
                    {region.city} / {region.district}
                  </p>
                  <p className="text-xs text-purple-500">
                    {region.neighborhood ?? 'Mahalle belirtilmedi'}
                  </p>
                  <p className="text-[11px] text-purple-400">
                    Kayit: {formatDateTime(region.created_at)}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-purple-500">
              Henuz uzmanlik bolgesi tanimlanmadi. Yukaridaki formu kullanarak kayit olustur.
            </p>
          )}
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-3xl border border-purple-900/20 bg-gradient-to-br from-[#1a033c] via-[#241353] to-[#050017] p-6 text-white shadow-lg shadow-purple-900/30">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold">Sahibinden Scraper</h2>
              <p className="text-sm text-white/70">
                Bu ekran cron servisinin erisecegi parametreleri gosterir.
              </p>
            </div>
            <Link
              href="/docs/scraper-setup"
              className="text-xs font-semibold text-amber-200 underline decoration-dotted underline-offset-4"
            >
              Kurulum Notlari
            </Link>
          </div>

          <ScrapeJobForm
            regionId={primaryRegion?.id ?? null}
            initialValues={{
              city: primaryRegion?.city,
              district: primaryRegion?.district,
              neighborhood: primaryRegion?.neighborhood,
            }}
          />

          <div className="mt-5 space-y-3">
            {scrapeJobs.length > 0 ? (
              scrapeJobs.map((job) => (
                <article
                  key={job.id}
                  className="rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-xs text-white/80 backdrop-blur"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white">
                      {job.search_params?.city} / {job.search_params?.district}
                    </span>
                    <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] uppercase tracking-wide">
                      {job.status}
                    </span>
                  </div>
                  {job.search_params?.neighborhood ? (
                    <p className="mt-1 text-white/70">
                      Mahalle: {job.search_params.neighborhood as string}
                    </p>
                  ) : null}
                  <p className="mt-1 text-white/60">
                    Baslangic: {formatDateTime(job.scheduled_at)} | Bitis:{' '}
                    {formatDateTime(job.finished_at)}
                  </p>
                  {job.error ? (
                    <p className="mt-1 rounded-lg bg-red-500/20 px-3 py-1 text-red-100">
                      Hata: {job.error}
                    </p>
                  ) : null}
                </article>
              ))
            ) : (
              <p className="rounded-2xl border border-dashed border-white/30 px-4 py-6 text-center text-sm text-white/70">
                Henuz bir scraping gorevi olusturulmadÄ±. Cron servisiniz hazir oldugunda ilk gorevi ekleyin.
              </p>
            )}
          </div>
        </div>

        <div className="rounded-3xl border border-purple-100/30 bg-white/80 p-6 text-purple-900 shadow-lg shadow-purple-200/40 backdrop-blur">
          <h2 className="text-xl font-semibold text-purple-950">
            Rehberden Gelen Ilanlar
          </h2>
          <p className="text-sm text-purple-500">
            Musterilerinin paylastigi veya kendi portfoyune ekledigin kayitlar.
          </p>

          <form
            action={createManualListingAction}
            className="mt-4 grid gap-3 rounded-2xl border border-purple-200 bg-white p-4 shadow-inner shadow-purple-200/40"
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <label className="text-xs font-semibold uppercase tracking-[0.2em] text-purple-500">
                  Baslik
                </label>
                <input
                  name="title"
                  required
                  className="rounded-xl border border-purple-200 px-3 py-2 text-sm text-purple-900 focus:border-purple-500 focus:outline-none"
                />
              </div>
              <div className="flex gap-3">
                <input
                  name="price"
                  placeholder="Fiyat"
                  className="flex-1 rounded-xl border border-purple-200 px-3 py-2 text-sm text-purple-900 focus:border-purple-500 focus:outline-none"
                />
                <input
                  name="currency"
                  defaultValue="TRY"
                  className="w-20 rounded-xl border border-purple-200 px-3 py-2 text-sm text-purple-900 focus:border-purple-500 focus:outline-none"
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <label className="text-xs font-semibold uppercase tracking-[0.2em] text-purple-500">
                  Kisi
                </label>
                <select
                  name="contact_id"
                  className="rounded-xl border border-purple-200 px-3 py-2 text-sm text-purple-900 focus:border-purple-500 focus:outline-none"
                  defaultValue=""
                >
                  <option value="">Rehberden kisi sec (opsiyonel)</option>
                  {contacts.map((contact) => (
                    <option key={contact.id} value={contact.id}>
                      {contact.full_name ?? 'Isimsiz'} - {contact.phone ?? 'Telefon yok'}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-xs font-semibold uppercase tracking-[0.2em] text-purple-500">
                  Ilan Linki
                </label>
                <input
                  name="url"
                  placeholder="https://"
                  className="rounded-xl border border-purple-200 px-3 py-2 text-sm text-purple-900 focus:border-purple-500 focus:outline-none"
                />
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-xs font-semibold uppercase tracking-[0.2em] text-purple-500">
                Aciklama
              </label>
              <textarea
                name="description"
                rows={3}
                className="rounded-xl border border-purple-200 px-3 py-2 text-sm text-purple-900 focus:border-purple-500 focus:outline-none"
                placeholder="Kisa notlar..."
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="rounded-[16px] bg-gradient-to-r from-[#6c1dff] to-[#b517ff] px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-purple-400/40 transition hover:scale-[1.02]"
              >
                Listeye Ekle
              </button>
            </div>
          </form>

          <div className="mt-4 space-y-3">
            {manualListings.length > 0 ? (
              manualListings.map((listing) => (
                <article
                  key={listing.id}
                  className="rounded-2xl border border-purple-200 bg-white px-4 py-3 shadow-sm shadow-purple-200/40"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-purple-900">
                        {listing.title ?? 'Isimsiz portfoy'}
                      </p>
                      <p className="text-xs text-purple-500">
                        {listing.price
                          ? `${listing.price.toLocaleString('tr-TR')} ${listing.currency ?? 'TRY'}`
                          : 'Fiyat belirtilmedi'}
                      </p>
                    </div>
                    {listing.url ? (
                      <Link
                        href={listing.url}
                        target="_blank"
                        className="rounded-full border border-purple-300 px-3 py-1 text-xs font-semibold text-purple-600 transition hover:bg-purple-50"
                      >
                        Linki ac
                      </Link>
                    ) : null}
                  </div>
                  {listing.description ? (
                    <p className="mt-2 text-xs text-purple-500 line-clamp-2">
                      {listing.description}
                    </p>
                  ) : null}
                </article>
              ))
            ) : (
              <p className="rounded-2xl border border-dashed border-purple-200 px-4 py-6 text-center text-sm text-purple-500">
                Henuz manuel ilan eklenmedi. Rehberinden gelen talepleri buraya kaydedebilirsin.
              </p>
            )}
          </div>
        </div>
      </section>

      <section className="rounded-3xl border border-purple-100/20 bg-white/80 p-6 text-purple-900 shadow-inner shadow-purple-200/40 backdrop-blur">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-xl font-semibold text-purple-950">
              Harici Ilar
            </h2>
            <p className="text-sm text-purple-500">
              Scraper veya dis veri kaynaklarindan gelen kayitlar burada listelenir.
            </p>
          </div>
          <Link
            href="/raporlar"
            className="rounded-full border border-purple-200 px-4 py-2 text-xs font-semibold text-purple-600 transition hover:bg-purple-50"
          >
            Rapor olustur
          </Link>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {externalListings.length > 0 ? (
            externalListings.map((listing) => (
              <article
                key={listing.id}
                className="rounded-2xl border border-purple-100 bg-white px-4 py-3 text-sm text-purple-900 shadow-sm shadow-purple-200/40"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-purple-900">
                      {listing.title ?? 'Baslik belirtilmedi'}
                    </p>
                    <p className="text-xs text-purple-500">
                      {listing.price
                        ? `${listing.price.toLocaleString('tr-TR')} ${listing.currency ?? 'TRY'}`
                        : 'Fiyat bilgisi yok'}
                    </p>
                    <p className="text-[11px] text-purple-400">
                      Kaynak: {listing.source ?? 'bilinmiyor'}
                    </p>
                    <p className="text-[11px] text-purple-400">
                      Yayim: {formatDateTime(listing.published_at)}
                    </p>
                  </div>
                  {listing.url ? (
                    <Link
                      href={listing.url}
                      target="_blank"
                      className="rounded-full border border-purple-200 px-3 py-1 text-xs font-semibold text-purple-600 transition hover:bg-purple-50"
                    >
                      Goruntule
                    </Link>
                  ) : null}
                </div>
                {listing.description ? (
                  <p className="mt-2 text-xs text-purple-600 line-clamp-3">
                    {listing.description}
                  </p>
                ) : null}
              </article>
            ))
          ) : (
            <p className="rounded-2xl border border-dashed border-purple-200 px-4 py-6 text-center text-sm text-purple-500 md:col-span-2 xl:col-span-3">
              Henuz dis kaynaklardan veri gelmedi. Scraper gorevinizi calistirdiktan sonra kayitlar burada gosterilecek.
            </p>
          )}
        </div>
      </section>

      <Suspense fallback={null}>
        <pre className="rounded-3xl border border-purple-100/30 bg-white/60 p-4 text-xs text-purple-500 shadow-inner shadow-purple-200/30">
          Son güncelleme: {new Date().toLocaleString('tr-TR')}
        </pre>
      </Suspense>
    </div>
  )
}

