import { notFound } from 'next/navigation'
import { createSupabaseServiceRoleClient } from '@/lib/supabase/service'
import SignForm from '@/components/signature/sign-form'

type SignPageProps = {
  params: Promise<{ token: string }>
}

export const dynamic = 'force-dynamic'

export default async function SignPage({ params }: SignPageProps) {
  const { token } = await params
  const supabase = createSupabaseServiceRoleClient()

  const { data: request } = await supabase
    .from('signature_requests')
    .select(
      'id, request_token, verification_method, expires_at, completed_at, documents(title, file_path, customers(first_name, last_name))'
    )
    .eq('request_token', token)
    .maybeSingle()

  if (!request) {
    notFound()
  }

  const isExpired = Boolean(
    request.expires_at && new Date(request.expires_at) < new Date()
  )
  const isCompleted = request.completed_at !== null

  let signedUrl: string | null = null

  if (request.documents?.file_path) {
    const { data } = await supabase.storage
      .from('documents')
      .createSignedUrl(request.documents.file_path, 60 * 60)
    signedUrl = data?.signedUrl ?? null
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-purple-900 to-amber-500 px-4 py-16">
      <div className="mx-auto max-w-3xl space-y-8 rounded-3xl border border-white/10 bg-white/10 p-8 text-white backdrop-blur-lg">
        <header className="space-y-3 text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white/70">
            Resital Pozitif Gayrimenkul Dijital Imza
          </span>
          <h1 className="text-3xl font-semibold">Belge Imza Onayi</h1>
          <p className="text-sm text-white/80">
            Guvenli imza surecini tamamlamak icin asagidaki bilgileri dogrulayin ve imzanizi atin.
          </p>
        </header>

        {isExpired ? (
          <div className="rounded-2xl border border-amber-300 bg-amber-100/80 px-4 py-3 text-sm text-amber-800">
            Bu imza talebinin suresi doldu. Lutfen emlak danismaninizdan yeni bir davet isteyin.
          </div>
        ) : null}

        {isCompleted ? (
          <div className="rounded-2xl border border-emerald-300 bg-emerald-100/80 px-4 py-3 text-sm text-emerald-800">
            Bu belge{' '}
            {request.completed_at
              ? new Date(request.completed_at).toLocaleString('tr-TR')
              : ''}{' '}
            tarihinde imzalanmistir. Yeniden imza atmaya gerek yoktur.
          </div>
        ) : null}

        {!isExpired && !isCompleted ? (
          <div className="rounded-3xl border border-white/20 bg-white p-6 text-slate-800 shadow-xl">
            <SignForm
              token={token}
              documentTitle={request.documents?.title ?? 'Belge'}
              customerName={
                request.documents?.customers
                  ? `${request.documents.customers.first_name} ${request.documents.customers.last_name}`
                  : undefined
              }
              signedUrl={signedUrl}
            />
          </div>
        ) : null}

        <footer className="text-center text-xs text-white/60">
          Islem ID:{' '}
          <span className="font-mono">{request.request_token}</span> -{' '}
          Dogrulama yontemi:{' '}
          {request.verification_method === 'sms' ? 'SMS' : 'E-posta'}
        </footer>
      </div>
    </div>
  )
}