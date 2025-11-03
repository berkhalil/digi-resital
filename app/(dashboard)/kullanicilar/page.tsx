import { redirect } from 'next/navigation'
import { createSupabaseServerComponentClient } from '@/lib/supabase/server'
import { UserCard } from '@/components/users/user-card'

type UserRecord = {
  id: string
  email: string | null
  full_name: string | null
  role: string | null
  created_at: string | null
}

export const dynamic = 'force-dynamic'

export default async function KullanicilarPage() {
  const supabase = await createSupabaseServerComponentClient()
  const {
    data: { session },
  } = await supabase.auth.getSession()

  const userId = session?.user.id
  if (!userId) {
    redirect('/login')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId!)
    .maybeSingle()

  if (profile?.role !== 'admin') {
    return (
      <div className="rounded-3xl border border-purple-100 bg-white p-10 text-center shadow-lg shadow-purple-100/60">
        <h2 className="text-2xl font-semibold text-purple-950">Yetkisiz erisim</h2>
        <p className="mt-3 text-sm text-slate-600">
          Kullanicilar ekranina yalnizca yoneticiler erisebilir.
        </p>
      </div>
    )
  }

  const { data: usersRaw } = await supabase
    .from('profiles')
    .select('id, email, full_name, role, created_at')
    .order('created_at', { ascending: false })

  const users: UserRecord[] = Array.isArray(usersRaw) ? usersRaw : []

  return (
    <div className="space-y-8">
      <section className="rounded-3xl border border-purple-100 bg-white p-6 shadow-lg shadow-purple-100/60">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-purple-400">Kullanici yonetimi</p>
            <h1 className="text-2xl font-semibold text-purple-950">Aktif kullanicilar</h1>
            <p className="text-sm text-slate-600">
              Bu ekrandan kullanici bilgilerini guncelleyebilir, rol atayabilir veya hesabini silebilirsiniz.
            </p>
          </div>
          <span className="rounded-full bg-purple-50 px-4 py-1 text-xs font-semibold text-purple-600">
            Toplam: {users.length}
          </span>
        </div>
      </section>

      <section className="space-y-4">
        {users.length === 0 ? (
          <p className="rounded-3xl border border-dashed border-purple-100 bg-white p-8 text-center text-sm text-slate-500 shadow-inner shadow-purple-100/50">
            Kayitli kullanici bulunmuyor. Ayarlar sayfasindan yeni kullanici ekleyebilirsiniz.
          </p>
        ) : (
          users.map((user) => <UserCard key={user.id} user={user} />)
        )}
      </section>
    </div>
  )
}
