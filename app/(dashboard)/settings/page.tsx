import Link from 'next/link'
import { createSupabaseServerComponentClient } from '@/lib/supabase/server'
import InviteUserForm from '@/components/settings/invite-user-form'
import {
  approveResetRequestAction,
  rejectResetRequestAction,
} from '@/app/actions'

export const dynamic = 'force-dynamic'

export default async function SettingsPage() {
  const supabase = await createSupabaseServerComponentClient()
  const {
    data: { session },
  } = await supabase.auth.getSession()

  const userId = session?.user.id
  if (!userId) {
    return null
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle()

  if (profile?.role !== 'admin') {
    return (
      <div className="rounded-3xl border border-purple-100 bg-white p-10 text-center shadow-lg shadow-purple-100/60">
        <h2 className="text-2xl font-semibold text-purple-950">Yetkisiz erisim</h2>
        <p className="mt-3 text-sm text-slate-600">
          Ayarlar ekranina yalnizca yoneticiler erisebilir. Lutfen menuden diger sayfalara gecis yapin.
        </p>
      </div>
    )
  }

  const { data: resetRequestsRaw } = await supabase
    .from('reset_requests')
    .select('id, status, created_at, user_id, profiles(email, full_name)')
    .order('created_at', { ascending: true })
  const resetRequests = Array.isArray(resetRequestsRaw) ? resetRequestsRaw : []

  return (
    <div className="space-y-10">
      <section className="rounded-3xl border border-purple-100 bg-white p-6 shadow-lg shadow-purple-100/60">
        <div className="mb-6">
          <p className="text-xs uppercase tracking-[0.3em] text-purple-400">
            Kullanici daveti
          </p>
          <h2 className="mt-2 text-2xl font-semibold text-purple-950">
            Yeni kullanicilar ekleyin
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Gecici sifre tanimlayarak yeni danisman veya yonetici olusturabilir, bilgileri ilgili kisilere iletebilirsiniz.
          </p>
        </div>

        <InviteUserForm />
      </section>

      <section className="rounded-3xl border border-purple-100 bg-white p-6 shadow-lg shadow-purple-100/60">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <h3 className="text-lg font-semibold text-purple-950">Aktif kullanicilar</h3>
            <p className="text-sm text-slate-500">
              Tum kayitlari gormek, rollerini guncellemek veya hesaplari silmek icin yeni yonetim sayfasini kullanin.
            </p>
          </div>
          <Link
            href="/kullanicilar"
            className="inline-flex items-center rounded-full bg-purple-600 px-4 py-2 text-xs font-semibold text-white shadow shadow-purple-300/50 transition hover:bg-purple-700"
          >
            Kullanicilar sayfasina git
          </Link>
        </div>
      </section>

      <section className="rounded-3xl border border-purple-100 bg-white p-6 shadow-lg shadow-purple-100/60">
        <div className="mb-6">
          <h3 className="text-lg font-semibold text-purple-950">Sifre sifirlama talepleri</h3>
          <p className="text-sm text-slate-500">
            Kullanici yeni sifre talep ettiginde burada listelenir. Onayladiginizda gecici sifre belirleyip kullaniciya iletmeniz gerekir.
          </p>
        </div>

        <div className="space-y-4">
          {resetRequests.length === 0 ? (
            <p className="rounded-2xl border border-purple-100 bg-purple-50/60 py-6 text-center text-sm text-slate-500">
              Bekleyen talep bulunmuyor.
            </p>
          ) : (
            resetRequests.map((request) => {
              const statusBadgeClass =
                request.status === 'approved'
                  ? 'inline-flex items-center rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700'
                  : request.status === 'rejected'
                    ? 'inline-flex items-center rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-700'
                    : 'inline-flex items-center rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700'

              return (
                <article
                  key={request.id}
                  className="rounded-2xl border border-purple-100 bg-purple-50/60 p-5 shadow shadow-purple-100/60"
                >
                  <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div>
                      <h4 className="text-sm font-semibold text-purple-900">
                        {request.profiles?.full_name ?? 'Kullanici'}
                      </h4>
                      <p className="text-xs text-slate-500">
                        {request.profiles?.email ?? 'E-posta tanimsiz'}
                      </p>
                      <p className="mt-1 text-xs text-purple-500">
                        Talep tarihi:{' '}
                        {request.created_at
                          ? new Date(request.created_at).toLocaleString('tr-TR')
                          : '-'}
                      </p>
                    </div>
                    <span className={statusBadgeClass}>
                      {request.status === 'approved'
                        ? 'Onaylandi'
                        : request.status === 'rejected'
                          ? 'Reddedildi'
                          : 'Bekliyor'}
                    </span>
                  </div>

                  {request.status === 'pending' ? (
                    <div className="mt-4 flex flex-wrap gap-3">
                      <form action={approveResetRequestAction} className="flex items-center gap-2">
                        <input type="hidden" name="request_id" value={request.id} />
                        <input
                          type="text"
                          name="new_password"
                          required
                          placeholder="Yeni gecici sifre"
                          className="w-48 rounded-full border border-purple-200 bg-white px-4 py-1.5 text-xs outline-none transition focus:border-purple-400"
                        />
                        <button
                          type="submit"
                          className="inline-flex items-center rounded-full bg-emerald-500 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-600"
                        >
                          Onayla
                        </button>
                      </form>
                      <form action={rejectResetRequestAction}>
                        <input type="hidden" name="request_id" value={request.id} />
                        <button
                          type="submit"
                          className="inline-flex items-center rounded-full bg-red-100 px-4 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-200"
                        >
                          Reddet
                        </button>
                      </form>
                    </div>
                  ) : null}
                </article>
              )
            })
          )}
        </div>
      </section>
    </div>
  )
}
