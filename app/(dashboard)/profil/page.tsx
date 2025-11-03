import Image from 'next/image'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createSupabaseServerComponentClient } from '@/lib/supabase/server'
import {
  markNotificationReadAction,
  upsertProfileBioAction,
} from '@/app/actions'

type ProfileRecord = {
  full_name: string | null
  headline: string | null
  bio: string | null
  phone: string | null
  email: string | null
  whatsapp: string | null
  instagram: string | null
  facebook: string | null
  twitter: string | null
  linkedin: string | null
  website: string | null
  slug: string | null
  expertise_tags: string[] | null
  avatar_url: string | null
  cover_image_url: string | null
  role: string | null
  created_at: string | null
}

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
  delivered_at: string | null
}

const formatDateTime = (value: string | null) => {
  if (!value) return '-'
  return new Date(value).toLocaleString('tr-TR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const formatDate = (value: string | null) => {
  if (!value) return '-'
  return new Date(value).toLocaleDateString('tr-TR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
}

const resolveInitials = (value: string | null | undefined) => {
  if (!value) return 'RP'
  const parts = value
    .split(/\s+/)
    .map((part) => part.trim())
    .filter(Boolean)
  if (parts.length === 0) return 'RP'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase()
}

const resolveSiteUrl = () => {
  const envUrl =
    process.env.NEXT_PUBLIC_APP_URL ??
    process.env.NEXT_PUBLIC_SITE_URL ??
    process.env.SITE_URL ??
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null)
  return envUrl ? envUrl.replace(/\/$/, '') : null
}

const toLinkSafe = (value: string | null) => {
  if (!value) return null
  if (/^https?:\/\//i.test(value)) {
    return value
  }
  return `https://${value.replace(/^\/+/, '')}`
}

const sanitizePhone = (value: string | null) => {
  if (!value) return null
  let digits = value.replace(/[^\d+]/g, '')
  if (!digits) return null
  if (digits.startsWith('00')) {
    digits = `+${digits.slice(2)}`
  }
  if (!digits.startsWith('+')) {
    if (digits.length === 10 && digits.startsWith('5')) {
      digits = `+90${digits}`
    } else if (digits.length === 11 && digits.startsWith('0')) {
      digits = `+90${digits.slice(1)}`
    } else {
      digits = `+${digits}`
    }
  }
  return digits
}

const buildTelHref = (value: string | null) => {
  const normalized = sanitizePhone(value)
  return normalized ? `tel:${normalized}` : null
}

const buildWhatsAppLink = (value: string | null) => {
  const normalized = sanitizePhone(value)
  return normalized ? `https://wa.me/${normalized.replace('+', '')}` : null
}

const roleLabels: Record<string, string> = {
  admin: 'Yonetici',
  agent: 'Danisman',
}

const statusLabels: Record<string, string> = {
  delivered: 'Gonderildi',
  draft: 'Taslak',
  pending: 'Beklemede',
}

export const dynamic = 'force-dynamic'

export default async function ProfilePage() {
  const supabase = await createSupabaseServerComponentClient()
  const {
    data: { session },
  } = await supabase.auth.getSession()

  const userId = session?.user.id
  if (!userId) {
    redirect('/login')
  }

  const [
    profileResponse,
    regionsResponse,
    notificationsResponse,
    reportsResponse,
    contactsCountResponse,
    externalListingsCountResponse,
    manualListingsCountResponse,
  ] = await Promise.all([
    supabase
      .from('profiles')
      .select(
        'full_name, headline, bio, phone, email, whatsapp, instagram, facebook, twitter, linkedin, website, slug, expertise_tags, avatar_url, cover_image_url, role, created_at'
      )
      .eq('id', userId)
      .maybeSingle<ProfileRecord>(),
    supabase
      .from('regions')
      .select('id, city, district, neighborhood')
      .eq('profile_id', userId)
      .order('created_at', { ascending: true })
      .limit(6)
      .returns<RegionRecord[]>(),
    supabase
      .from('notifications')
      .select('id, type, payload, created_at, read_at')
      .eq('profile_id', userId)
      .order('created_at', { ascending: false })
      .limit(5)
      .returns<NotificationRecord[]>(),
    supabase
      .from('reports')
      .select('id, title, status, delivered_at')
      .eq('profile_id', userId)
      .order('delivered_at', { ascending: false })
      .limit(4)
      .returns<ReportRecord[]>(),
    supabase
      .from('contacts')
      .select('id', { count: 'exact', head: true })
      .eq('profile_id', userId),
    supabase
      .from('listings_external')
      .select('id', { count: 'exact', head: true })
      .eq('profile_id', userId),
    supabase
      .from('listings_manual')
      .select('id', { count: 'exact', head: true })
      .eq('profile_id', userId),
  ])

  const profile = profileResponse.data ?? null

  const regions = regionsResponse.data ?? []
  const notifications = notificationsResponse.data ?? []
  const reports = reportsResponse.data ?? []
  const contactsCount = contactsCountResponse.count ?? 0
  const externalListingsCount = externalListingsCountResponse.count ?? 0
  const manualListingsCount = manualListingsCountResponse.count ?? 0

  const siteUrl = resolveSiteUrl()
  const publicProfileUrl =
    siteUrl && profile?.slug ? `${siteUrl}/p/${profile.slug}` : null

  const expertiseDefault = profile?.expertise_tags?.join(', ') ?? ''
  const createdAtText = formatDate(profile?.created_at ?? null)
  const bioParagraphs =
    profile?.bio
      ?.split(/\r?\n/)
      .map((paragraph) => paragraph.trim())
      .filter(Boolean) ?? []
  const phoneHref = buildTelHref(profile?.phone ?? null)
  const whatsappHref = buildWhatsAppLink(
    profile?.whatsapp ?? profile?.phone ?? null
  )
  const instagramHref = profile?.instagram
    ? toLinkSafe(
        profile.instagram.startsWith('@')
          ? `https://instagram.com/${profile.instagram.slice(1)}`
          : profile.instagram
      )
    : null
  const facebookHref = toLinkSafe(profile?.facebook ?? null)
  const twitterHref = profile?.twitter
    ? toLinkSafe(
        profile.twitter.startsWith('@')
          ? `https://twitter.com/${profile.twitter.slice(1)}`
          : profile.twitter
      )
    : null
  const linkedinHref = profile?.linkedin
    ? toLinkSafe(
        profile.linkedin.startsWith('@')
          ? `https://www.linkedin.com/in/${profile.linkedin.slice(1)}`
          : profile.linkedin
      )
    : null
  const websiteHref = toLinkSafe(profile?.website ?? null)
  const emailAddress = profile?.email ?? session?.user.email ?? null
  const emailHref = emailAddress ? `mailto:${emailAddress}` : null

  return (
    <div className="space-y-10">
      <section className="rounded-3xl border border-purple-100 bg-white/80 p-6 shadow-lg shadow-purple-200/60 backdrop-blur">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 items-center gap-4">
            <div className="relative h-20 w-20 overflow-hidden rounded-2xl border border-purple-200 bg-purple-100 shadow-inner shadow-purple-200/60">
              {profile?.avatar_url ? (
                <Image
                  src={profile.avatar_url}
                  alt={profile.full_name ?? 'Profil'}
                  fill
                  className="object-cover"
                  sizes="80px"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-2xl font-semibold text-purple-700">
                  {resolveInitials(profile?.full_name)}
                </div>
              )}
            </div>
            <div className="space-y-1">
              <p className="text-xs uppercase tracking-[0.3em] text-purple-400">
                Profil bilgileri
              </p>
              <h1 className="text-2xl font-semibold text-purple-950">
                {profile?.full_name ?? session?.user.email ?? 'Danisman'}
              </h1>
              <p className="text-sm text-purple-500">
                {roleLabels[profile?.role ?? 'agent'] ?? 'Danisman'}
                {profile?.headline ? ` | ${profile.headline}` : null}
              </p>
              <p className="text-xs text-slate-500">
                Kayit tarihi: {createdAtText}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            {publicProfileUrl ? (
              <Link
                href={publicProfileUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-purple-600 px-5 py-2 text-sm font-semibold text-white shadow shadow-purple-300/60 transition hover:bg-purple-700"
              >
                Bio sayfasini goruntule
              </Link>
            ) : (
              <span className="rounded-full border border-purple-200 px-4 py-2 text-xs text-purple-500">
                Bio linkini olusturmak icin slug alanini doldurun.
              </span>
            )}
            <div className="grid gap-2 rounded-2xl border border-purple-100 bg-purple-50/80 px-4 py-3 text-sm text-purple-700 shadow-inner shadow-purple-100/60">
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase tracking-[0.2em] text-purple-400">
                  Rehber
                </span>
                <span className="font-semibold text-purple-800">
                  {contactsCount}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase tracking-[0.2em] text-purple-400">
                  Harici ilan
                </span>
                <span className="font-semibold text-purple-800">
                  {externalListingsCount}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase tracking-[0.2em] text-purple-400">
                  Manuel ilan
                </span>
                <span className="font-semibold text-purple-800">
                  {manualListingsCount}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="rounded-3xl border border-purple-100 bg-white/90 p-6 shadow-lg shadow-purple-200/60 backdrop-blur">
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-purple-400">
                Profil duzenleme
              </p>
              <h2 className="mt-1 text-xl font-semibold text-purple-950">
                Kendinizi tanitin
              </h2>
              <p className="text-sm text-slate-500">
                Bio ve iletisim bilgilerinizi guncelleyerek paylasilabilir kamu sayfasi olusturun.
              </p>
            </div>
          </div>

          <form
            action={upsertProfileBioAction}
            className="mt-6 grid gap-6"
          >
            <div className="grid gap-4 md:grid-cols-2">
              <label className="grid gap-2 text-sm">
                <span className="font-semibold text-purple-800">Ad Soyad</span>
                <input
                  name="full_name"
                  defaultValue={profile?.full_name ?? ''}
                  placeholder="Ornek: Berk Halil"
                  className="rounded-2xl border border-purple-200 bg-white px-4 py-2 text-sm text-slate-700 shadow-inner shadow-purple-100/50 outline-none transition focus:border-purple-400 focus:ring-2 focus:ring-purple-100"
                />
              </label>

              <label className="grid gap-2 text-sm">
                <span className="font-semibold text-purple-800">Unvan</span>
                <input
                  name="headline"
                  defaultValue={profile?.headline ?? ''}
                  placeholder="Ornek: Cekmekoy luks konut uzmani"
                  className="rounded-2xl border border-purple-200 bg-white px-4 py-2 text-sm text-slate-700 shadow-inner shadow-purple-100/50 outline-none transition focus:border-purple-400 focus:ring-2 focus:ring-purple-100"
                />
              </label>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <label className="grid gap-2 text-sm">
                <span className="font-semibold text-purple-800">Telefon</span>
                <input
                  name="phone"
                  defaultValue={profile?.phone ?? ''}
                  placeholder="+90..."
                  className="rounded-2xl border border-purple-200 bg-white px-4 py-2 text-sm text-slate-700 shadow-inner shadow-purple-100/50 outline-none transition focus:border-purple-400 focus:ring-2 focus:ring-purple-100"
                />
              </label>

              <label className="grid gap-2 text-sm">
                <span className="font-semibold text-purple-800">E-posta</span>
                <input
                  name="email"
                  type="email"
                  defaultValue={profile?.email ?? session?.user.email ?? ''}
                  placeholder="ornek@domain.com"
                  className="rounded-2xl border border-purple-200 bg-white px-4 py-2 text-sm text-slate-700 shadow-inner shadow-purple-100/50 outline-none transition focus:border-purple-400 focus:ring-2 focus:ring-purple-100"
                />
              </label>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <label className="grid gap-2 text-sm">
                <span className="font-semibold text-purple-800">WhatsApp</span>
                <input
                  name="whatsapp"
                  defaultValue={profile?.whatsapp ?? ''}
                  placeholder="Telefon veya baglanti"
                  className="rounded-2xl border border-purple-200 bg-white px-4 py-2 text-sm text-slate-700 shadow-inner shadow-purple-100/50 outline-none transition focus:border-purple-400 focus:ring-2 focus:ring-purple-100"
                />
              </label>
              <label className="grid gap-2 text-sm">
                <span className="font-semibold text-purple-800">Instagram</span>
                <input
                  name="instagram"
                  defaultValue={profile?.instagram ?? ''}
                  placeholder="@kullanici veya url"
                  className="rounded-2xl border border-purple-200 bg-white px-4 py-2 text-sm text-slate-700 shadow-inner shadow-purple-100/50 outline-none transition focus:border-purple-400 focus:ring-2 focus:ring-purple-100"
                />
              </label>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <label className="grid gap-2 text-sm">
                <span className="font-semibold text-purple-800">Facebook</span>
                <input
                  name="facebook"
                  defaultValue={profile?.facebook ?? ''}
                  placeholder="Profil url veya @kullanici"
                  className="rounded-2xl border border-purple-200 bg-white px-4 py-2 text-sm text-slate-700 shadow-inner shadow-purple-100/50 outline-none transition focus:border-purple-400 focus:ring-2 focus:ring-purple-100"
                />
              </label>
              <label className="grid gap-2 text-sm">
                <span className="font-semibold text-purple-800">Twitter (X)</span>
                <input
                  name="twitter"
                  defaultValue={profile?.twitter ?? ''}
                  placeholder="@kullanici veya url"
                  className="rounded-2xl border border-purple-200 bg-white px-4 py-2 text-sm text-slate-700 shadow-inner shadow-purple-100/50 outline-none transition focus:border-purple-400 focus:ring-2 focus:ring-purple-100"
                />
              </label>
            </div>

            <label className="grid gap-2 text-sm">
              <span className="font-semibold text-purple-800">LinkedIn</span>
              <input
                name="linkedin"
                defaultValue={profile?.linkedin ?? ''}
                placeholder="https://www.linkedin.com/in/..."
                className="rounded-2xl border border-purple-200 bg-white px-4 py-2 text-sm text-slate-700 shadow-inner shadow-purple-100/50 outline-none transition focus:border-purple-400 focus:ring-2 focus:ring-purple-100"
              />
            </label>

            <div className="grid gap-4 md:grid-cols-2">
              <label className="grid gap-2 text-sm">
                <span className="font-semibold text-purple-800">Web sitesi</span>
                <input
                  name="website"
                  defaultValue={profile?.website ?? ''}
                  placeholder="https://"
                  className="rounded-2xl border border-purple-200 bg-white px-4 py-2 text-sm text-slate-700 shadow-inner shadow-purple-100/50 outline-none transition focus:border-purple-400 focus:ring-2 focus:ring-purple-100"
                />
              </label>
              <label className="grid gap-2 text-sm">
                <span className="font-semibold text-purple-800">Bio slug</span>
                <input
                  name="slug"
                  defaultValue={profile?.slug ?? ''}
                  placeholder="kendi-url-adresiniz"
                  className="rounded-2xl border border-purple-200 bg-white px-4 py-2 text-sm text-slate-700 shadow-inner shadow-purple-100/50 outline-none transition focus:border-purple-400 focus:ring-2 focus:ring-purple-100"
                />
                <span className="text-xs text-slate-500">
                  Kamu sayfaniz: {siteUrl ? `${siteUrl}/p/` : '/p/'}{profile?.slug ?? 'slug'}
                </span>
              </label>
            </div>

            <label className="grid gap-2 text-sm">
              <span className="font-semibold text-purple-800">
                Uzmanlik etiketleri
              </span>
              <input
                name="expertise_tags"
                defaultValue={expertiseDefault}
                placeholder="luks konut, ticari, yatirim"
                className="rounded-2xl border border-purple-200 bg-white px-4 py-2 text-sm text-slate-700 shadow-inner shadow-purple-100/50 outline-none transition focus:border-purple-400 focus:ring-2 focus:ring-purple-100"
              />
              <span className="text-xs text-slate-500">
                Virgulle ayirin. Bio sayfasinda #etiket olarak gosterilir.
              </span>
            </label>

            <label className="grid gap-2 text-sm">
              <span className="font-semibold text-purple-800">Bio</span>
              <textarea
                name="bio"
                defaultValue={profile?.bio ?? ''}
                rows={6}
                placeholder="Musterileriniz icin kendinizi ve calisma seklinize dair bilgi paylasin."
                className="rounded-3xl border border-purple-200 bg-white px-4 py-3 text-sm text-slate-700 shadow-inner shadow-purple-100/50 outline-none transition focus:border-purple-400 focus:ring-2 focus:ring-purple-100"
              />
              <span className="text-xs text-slate-500">
                Paragraflari bos satirla ayirabilirsiniz. Bio sayfasi mobil odakli olarak gosterilir.
              </span>
            </label>

            <div className="grid gap-6 md:grid-cols-2">
              <div className="grid gap-3 rounded-3xl border border-purple-100 bg-purple-50/70 p-4 shadow-inner shadow-purple-200/50">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-purple-900">
                    Profil fotografi
                  </span>
                  {profile?.avatar_url ? (
                    <label className="flex items-center gap-2 text-xs text-purple-600">
                      <input
                        type="checkbox"
                        name="remove_avatar"
                        value="1"
                        className="h-4 w-4 rounded border border-purple-200 text-purple-600 focus:ring-purple-400"
                      />
                      Kaldir
                    </label>
                  ) : null}
                </div>
                <div className="flex items-center gap-3">
                  <div className="relative h-16 w-16 overflow-hidden rounded-xl border border-purple-200 bg-white shadow-inner shadow-purple-200/60">
                    {profile?.avatar_url ? (
                      <Image
                        src={profile.avatar_url}
                        alt="Profil onizleme"
                        fill
                        className="object-cover"
                        sizes="64px"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-lg font-semibold text-purple-700">
                        {resolveInitials(profile?.full_name)}
                      </div>
                    )}
                  </div>
                  <div className="flex-1 text-xs text-purple-600">
                    <p>Mobil bio sayfasinda kare olarak gosterilir.</p>
                    <p className="mt-1 text-purple-400">
                      .jpg veya .png, en fazla 10MB
                    </p>
                  </div>
                </div>
                <input
                  type="file"
                  name="avatar_image"
                  accept="image/png,image/jpeg,image/webp"
                  className="text-xs text-slate-600 file:mr-3 file:rounded-full file:border-0 file:bg-purple-600 file:px-4 file:py-2 file:text-xs file:font-semibold file:text-white file:shadow file:shadow-purple-300/50 hover:file:bg-purple-700"
                />
              </div>

              <div className="grid gap-3 rounded-3xl border border-amber-100 bg-amber-50/70 p-4 shadow-inner shadow-amber-200/50">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-amber-900">
                    Kapak gorseli
                  </span>
                  {profile?.cover_image_url ? (
                    <label className="flex items-center gap-2 text-xs text-amber-700">
                      <input
                        type="checkbox"
                        name="remove_cover"
                        value="1"
                        className="h-4 w-4 rounded border border-amber-200 text-amber-600 focus:ring-amber-400"
                      />
                      Kaldir
                    </label>
                  ) : null}
                </div>
                <div className="relative h-24 overflow-hidden rounded-xl border border-amber-200 bg-white shadow-inner shadow-amber-200/60">
                  {profile?.cover_image_url ? (
                    <Image
                      src={profile.cover_image_url}
                      alt="Kapak onizleme"
                      fill
                      className="object-cover"
                      sizes="200px"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xs text-amber-500">
                      Bio sayfasinda banner olarak gosterilir.
                    </div>
                  )}
                </div>
                <input
                  type="file"
                  name="cover_image"
                  accept="image/png,image/jpeg,image/webp"
                  className="text-xs text-slate-600 file:mr-3 file:rounded-full file:border-0 file:bg-amber-500 file:px-4 file:py-2 file:text-xs file:font-semibold file:text-white file:shadow file:shadow-amber-300/50 hover:file:bg-amber-600"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                className="inline-flex items-center justify-center rounded-full bg-purple-600 px-6 py-2 text-sm font-semibold text-white shadow shadow-purple-300/60 transition hover:bg-purple-700"
              >
                Profili kaydet
              </button>
              {publicProfileUrl ? (
                <Link
                  href={publicProfileUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex items-center justify-center rounded-full border border-purple-200 px-5 py-2 text-sm font-semibold text-purple-700 transition hover:border-purple-300 hover:bg-purple-50"
                >
                  Bio sayfasini ac
                </Link>
              ) : (
                <span className="text-xs text-slate-500">
                  Link olusturmak icin slug belirleyin.
                </span>
              )}
            </div>
          </form>
        </div>

        <aside className="grid gap-6">
          <div className="rounded-3xl border border-purple-100 bg-white/80 p-5 shadow-inner shadow-purple-100/60">
            <h3 className="text-lg font-semibold text-purple-950">
              Bio onizlemesi
            </h3>
            <div className="mt-3 space-y-3 text-sm leading-relaxed text-slate-600">
              {bioParagraphs.length > 0 ? (
                bioParagraphs.map((paragraph, index) => (
                  <p key={`bio-${index}`}>{paragraph}</p>
                ))
              ) : (
                <p className="rounded-2xl border border-dashed border-purple-200 px-3 py-4 text-center text-xs text-slate-500">
                  Bio metni henuz eklenmedi.
                </p>
              )}
            </div>
          </div>

          <div className="rounded-3xl border border-purple-100 bg-white/80 p-5 shadow-inner shadow-purple-100/60">
            <h3 className="text-lg font-semibold text-purple-950">
              Sosyal baglantilar
            </h3>
            <div className="mt-3 grid gap-3 text-sm">
              <InfoRow
                label="Telefon"
                value={profile?.phone ?? '-'}
                href={phoneHref}
              />
              <InfoRow
                label="E-posta"
                value={emailAddress ?? '-'}
                href={emailHref}
              />
              <InfoRow
                label="WhatsApp"
                value={profile?.whatsapp ?? profile?.phone ?? '-'}
                href={whatsappHref}
              />
              <InfoRow
                label="Instagram"
                value={profile?.instagram ?? '-'}
                href={instagramHref}
              />
              <InfoRow
                label="Facebook"
                value={profile?.facebook ?? '-'}
                href={facebookHref}
              />
              <InfoRow
                label="Twitter (X)"
                value={profile?.twitter ?? '-'}
                href={twitterHref}
              />
              <InfoRow
                label="LinkedIn"
                value={profile?.linkedin ?? '-'}
                href={linkedinHref}
              />
              <InfoRow
                label="Web"
                value={profile?.website ?? '-'}
                href={websiteHref}
              />
            </div>
          </div>
        </aside>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-3xl border border-purple-100 bg-white p-6 shadow-lg shadow-purple-200/60">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-purple-400">
                Bildirimler
              </p>
              <h3 className="text-lg font-semibold text-purple-950">
                Son hareketler
              </h3>
            </div>
            <Link
              href="/raporlar"
              className="rounded-full border border-purple-200 px-3 py-1 text-xs font-semibold text-purple-600 transition hover:bg-purple-50"
            >
              Raporlara git
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {notifications.length > 0 ? (
              notifications.map((notification) => (
                <article
                  key={notification.id}
                  className="rounded-2xl border border-purple-100 bg-purple-50/70 px-4 py-3 text-sm text-purple-800 shadow-inner shadow-purple-100/60"
                >
                  <div className="flex items-center justify-between gap-3 text-xs text-purple-500">
                    <span>{formatDateTime(notification.created_at)}</span>
                    {notification.read_at ? (
                      <span className="rounded-full bg-emerald-100 px-3 py-0.5 text-[11px] font-semibold text-emerald-600">
                        okundu
                      </span>
                    ) : (
                      <form
                        action={markNotificationReadAction}
                        className="inline-flex"
                      >
                        <input
                          type="hidden"
                          name="notification_id"
                          value={notification.id}
                        />
                        <button
                          type="submit"
                          className="rounded-full bg-purple-600 px-3 py-0.5 text-[11px] font-semibold text-white shadow shadow-purple-300/50 transition hover:bg-purple-700"
                        >
                          okundu isaretle
                        </button>
                      </form>
                    )}
                  </div>
                  <p className="mt-2 text-sm font-semibold text-purple-950">
                    {(notification.payload?.title as string | undefined) ??
                      notification.type}
                  </p>
                  <p className="text-xs text-purple-600">
                    {(notification.payload?.message as string | undefined) ??
                      'Guncel durum bilgisi mevcut.'}
                  </p>
                </article>
              ))
            ) : (
              <p className="rounded-2xl border border-dashed border-purple-200 px-4 py-6 text-center text-sm text-purple-400">
                Henuz bildirim yok. Scraper ve rapor islemleri burada gosterilecek.
              </p>
            )}
          </div>
        </div>

        <div className="rounded-3xl border border-purple-100 bg-white p-6 shadow-lg shadow-purple-200/60">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-purple-400">
                Uzmanlik
              </p>
              <h3 className="text-lg font-semibold text-purple-950">
                Bolge ve rapor ozeti
              </h3>
            </div>
            <Link
              href="/kesfet"
              className="rounded-full border border-purple-200 px-3 py-1 text-xs font-semibold text-purple-600 transition hover:bg-purple-50"
            >
              Bolgeleri duzenle
            </Link>
          </div>
          <div className="mt-4 space-y-4">
            <div>
              <h4 className="text-sm font-semibold text-purple-800">
                Kayitli bolgeler
              </h4>
              <div className="mt-3 grid gap-3 text-sm md:grid-cols-2">
                {regions.length > 0 ? (
                  regions.map((region) => (
                    <div
                      key={region.id}
                      className="rounded-2xl border border-purple-100 bg-purple-50/60 px-4 py-3 text-purple-800 shadow-inner shadow-purple-100/60"
                    >
                      <p className="font-semibold text-purple-900">
                        {region.city} / {region.district}
                      </p>
                      <p className="text-xs text-purple-500">
                        {region.neighborhood ?? 'Mahalle belirtilmedi'}
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="rounded-2xl border border-dashed border-purple-200 px-3 py-5 text-center text-xs text-purple-400">
                    Henuz bolge eklenmedi.
                  </p>
                )}
              </div>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-purple-800">
                Rapor durumlari
              </h4>
              <div className="mt-3 space-y-3">
                {reports.length > 0 ? (
                  reports.map((report) => (
                    <article
                      key={report.id}
                      className="rounded-2xl border border-purple-100 bg-purple-50/60 px-4 py-3 text-sm text-purple-800 shadow-inner shadow-purple-100/60"
                    >
                      <p className="font-semibold text-purple-900">
                        {report.title}
                      </p>
                      <div className="mt-1 flex items-center justify-between text-xs text-purple-500">
                        <span>{formatDate(report.delivered_at)}</span>
                        <span className="rounded-full bg-purple-200 px-3 py-0.5 text-[11px] font-semibold text-purple-700">
                          {statusLabels[report.status] ?? report.status}
                        </span>
                      </div>
                    </article>
                  ))
                ) : (
                  <p className="rounded-2xl border border-dashed border-purple-200 px-3 py-5 text-center text-xs text-purple-400">
                    Hazir rapor bulunmuyor.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

type InfoRowProps = {
  label: string
  value: string
  href?: string | null
}

function InfoRow({ label, value, href }: InfoRowProps) {
  const displayValue =
    value && value.trim().length > 0 ? value : '-'
  const linkHref =
    href && href.trim().length > 0 ? href : null

  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-purple-100 bg-purple-50/70 px-4 py-3 text-sm text-purple-800 shadow-inner shadow-purple-100/60">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-purple-400">
          {label}
        </p>
        {linkHref ? (
          <Link
            href={linkHref}
            target="_blank"
            rel="noreferrer noopener"
            className="mt-1 inline-flex items-center gap-2 text-sm font-semibold text-purple-700 hover:underline"
          >
            {displayValue}
          </Link>
        ) : (
          <p className="mt-1 text-sm font-semibold text-purple-900">
            {displayValue}
          </p>
        )}
      </div>
    </div>
  )
}

