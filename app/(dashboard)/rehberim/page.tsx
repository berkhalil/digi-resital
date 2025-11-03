import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createSupabaseServerComponentClient } from '@/lib/supabase/server'
import { importContactsFromVcfAction } from '@/app/actions'

type ContactRecord = {
  id: string
  full_name: string | null
  phone: string | null
  email: string | null
  created_at: string
}

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString('tr-TR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })

export const dynamic = 'force-dynamic'

export default async function RehberimPage() {
  const supabase = await createSupabaseServerComponentClient()
  const sessionResponse = await supabase.auth.getSession()
  const userId = sessionResponse.data.session?.user.id

  if (!userId) {
    redirect('/login')
  }

  const [{ data: contactsData }, { count: totalContacts = 0 }] = await Promise.all([
    supabase
      .from('contacts')
      .select('id, full_name, phone, email, created_at')
      .eq('profile_id', userId)
      .order('created_at', { ascending: false })
      .limit(40)
      .returns<ContactRecord[]>(),
    supabase
      .from('contacts')
      .select('id', { count: 'exact', head: true })
      .eq('profile_id', userId),
  ])

  const contacts = contactsData ?? []

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-purple-100/30 bg-white/80 p-6 text-purple-900 shadow-lg shadow-purple-200/40 backdrop-blur">
        <header className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.4em] text-purple-400">
              Rehberim
            </p>
            <h1 className="text-2xl font-semibold text-purple-950">
              VCard rehberini içe aktar, müşteri kontaklarını yönet
            </h1>
            <p className="text-sm text-purple-500">
              KVKK onaylı müşterilerini sisteme yükleyerek keşfet ve rapor modülleriyle bağla.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="rounded-2xl border border-purple-200 bg-purple-50 px-4 py-3 text-sm text-purple-700 shadow-sm shadow-purple-200/40">
              <p className="text-[11px] uppercase tracking-[0.2em] text-purple-500">
                Toplam Kayıt
              </p>
              <p className="mt-1 text-lg font-semibold text-purple-900">{totalContacts}</p>
            </div>
            <Link
              href="/customers"
              className="rounded-full border border-purple-200 px-4 py-2 text-sm font-semibold text-purple-700 transition hover:bg-purple-50"
            >
              Müşteri oluştur
            </Link>
          </div>
        </header>

        <form
          action={importContactsFromVcfAction}
          className="mt-6 flex flex-col gap-3 rounded-2xl border border-purple-200 bg-white p-4 shadow-inner shadow-purple-200/40"
        >
          <div className="flex flex-col gap-2 text-sm text-purple-700">
            <label className="font-semibold">VCF dosyası yükle</label>
            <input type="file" name="vcf" accept=".vcf" required />
          </div>
          <label className="flex items-start gap-2 text-xs text-purple-600">
            <input type="checkbox" name="consent" required className="mt-1" /> KVKK kapsamında
            kişilerden açık rıza aldığımı onaylıyorum.
          </label>
          <div className="flex justify-end">
            <button
              type="submit"
              className="rounded-[16px] bg-gradient-to-r from-[#6c1dff] to-[#b517ff] px-6 py-2 text-sm font-semibold text-white shadow-lg shadow-purple-400/40 transition hover:scale-[1.02]"
            >
              Rehberi yükle
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-3xl border border-purple-100/30 bg-white/80 p-6 text-purple-900 shadow-lg shadow-purple-200/40 backdrop-blur">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-xl font-semibold text-purple-950">
              Son eklenen kişiler
            </h2>
            <p className="text-sm text-purple-500">
              Rehbere yeni aktardığın müşterileri burada görüntüleyebilirsin.
            </p>
          </div>
          <Link
            href="/kesfet"
            className="rounded-full border border-purple-200 px-4 py-2 text-xs font-semibold text-purple-600 transition hover:bg-purple-50"
          >
            Keşfet’e bağla
          </Link>
        </div>
        <div className="mt-4 space-y-3">
          {contacts.length > 0 ? (
            contacts.map((contact) => (
              <article
                key={contact.id}
                className="rounded-2xl border border-purple-200 bg-white px-4 py-3 shadow-sm shadow-purple-200/40"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold text-purple-900">
                      {contact.full_name ?? 'İsimsiz kişi'}
                    </p>
                    <p className="text-xs text-purple-500">
                      {contact.phone ?? 'Telefon yok'} · {contact.email ?? 'E-posta yok'}
                    </p>
                  </div>
                  <p className="text-xs text-purple-400">
                    Eklenme: {formatDate(contact.created_at)}
                  </p>
                </div>
              </article>
            ))
          ) : (
            <p className="rounded-2xl border border-dashed border-purple-200 px-4 py-6 text-center text-sm text-purple-500">
              Henüz rehbere kişi yüklenmedi. VCF dosyasıyla toplu aktarım yapabilir veya müşteri
              ekle ekranından tek tek kaydedebilirsin.
            </p>
          )}
        </div>
      </section>
    </div>
  )
}
