import { createSupabaseServerComponentClient } from '@/lib/supabase/server'
import { signInAction } from '@/app/actions'
import { redirect } from 'next/navigation'
import LoginForm from './login-form'

export const dynamic = 'force-dynamic'

export default async function LoginPage() {
  const supabase = await createSupabaseServerComponentClient()
  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (session) {
    redirect('/')
  }

  return (
    <div className="grid min-h-screen bg-gradient-to-br from-purple-950 via-purple-900 to-slate-900">
      <div className="flex flex-col items-center justify-center px-6 py-12">
        <div className="w-full max-w-md rounded-3xl border border-white/10 bg-white/5 p-8 backdrop-blur-lg">
          <div className="mb-6 text-center">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white/80">
              Resital Pozitif Gayrimenkul
            </span>
            <h1 className="mt-4 text-3xl font-semibold text-white">
              Dijital Imza Paneli
            </h1>
            <p className="mt-2 text-sm text-white/70">
              Yonetici tarafindan tanimlanan hesabinizla oturum acin.
            </p>
          </div>
          <LoginForm onSubmit={signInAction} />
          <p className="mt-6 text-center text-xs text-white/60">Sifre sifirlama talepleri yalnizca yonetici onayi ile gerceklestirilebilir. Lutfen yoneticinizle iletisime gecin.</p>
        </div>
      </div>
    </div>
  )
}
