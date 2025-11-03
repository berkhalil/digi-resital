import { createSupabaseServerComponentClient } from '@/lib/supabase/server'
import UploadDocumentForm from '@/components/documents/upload-document-form'
import {
  deleteDocumentAction,
  sendDocumentForSignatureAction,
} from '@/app/actions'

export const dynamic = 'force-dynamic'

type DocumentRow = {
  id: string
  title: string
  status: string
  file_path: string | null
  created_at: string | null
  agent_id: string | null
  customers: { first_name: string; last_name: string } | null
  profiles: { full_name: string | null; email: string | null } | null
  signature_requests:
    | Array<{
        request_token: string
        verification_method: string
        completed_at: string | null
        created_at: string | null
      }>
    | null
}

const statusBadgeStyles: Record<string, string> = {
  signed: 'bg-emerald-100 text-emerald-700',
  pending: 'bg-amber-100 text-amber-700',
  draft: 'bg-slate-100 text-slate-600',
}

export default async function DocumentsPage() {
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
  const isAdmin = profile?.role === 'admin'

  const customersQuery = supabase
    .from('customers')
    .select('id, first_name, last_name')
    .order('first_name', { ascending: true })

  if (!isAdmin) {
    customersQuery.eq('agent_id', userId)
  }

  const { data: customersRaw } = await customersQuery
  const customers = Array.isArray(customersRaw) ? customersRaw : []

  const documentsQuery = supabase
    .from('documents')
    .select(
      `
        id,
        title,
        status,
        file_path,
        created_at,
        agent_id,
        customers ( first_name, last_name ),
        profiles:profiles!documents_agent_id_fkey ( full_name, email ),
        signature_requests ( request_token, verification_method, completed_at, created_at )
      `
    )
    .order('created_at', { ascending: false })

  if (!isAdmin) {
    documentsQuery.eq('agent_id', userId)
  }

  const { data: documentsRaw } = await documentsQuery
  const documents: DocumentRow[] = Array.isArray(documentsRaw)
    ? (documentsRaw as DocumentRow[])
    : []

  const storage = supabase.storage.from('documents')
  const signedUrlMap = new Map<string, string>()

  if (documents.length > 0) {
    await Promise.all(
      documents
        .filter((document) => document.file_path)
        .map(async (document) => {
          const { data } = await storage.createSignedUrl(
            document.file_path as string,
            60 * 10
          )
          if (data?.signedUrl) {
            signedUrlMap.set(document.id, data.signedUrl)
          }
        })
    )
  }

  const totalDocuments = documents.length
  const signedDocuments = documents.filter(
    (document) => document.status === 'signed'
  ).length
  const pendingDocuments = documents.filter(
    (document) => document.status === 'pending'
  ).length
  const draftDocuments = documents.filter(
    (document) => document.status === 'draft'
  ).length

  return (
    <div className="space-y-10">
      {isAdmin ? (
        <section className="grid gap-4 rounded-3xl border border-purple-100 bg-white p-6 shadow-lg shadow-purple-100/60 md:grid-cols-4">
          {[
            {
              label: 'Toplam Sözleşme',
              value: totalDocuments,
              hint: 'Sistemde kayıtlı tüm sözleşmeler',
            },
            {
              label: 'İmzalananlar',
              value: signedDocuments,
              hint: 'Tamamlanan imza süreçleri',
            },
            {
              label: 'Bekleyenler',
              value: pendingDocuments,
              hint: 'İmza bekleyen gönderimler',
            },
            {
              label: 'Taslaklar',
              value: draftDocuments,
              hint: 'Hazırlanma aşamasında olanlar',
            },
          ].map((card) => (
            <article
              key={card.label}
              className="rounded-2xl border border-purple-100 bg-gradient-to-br from-white via-purple-50/70 to-white p-4 shadow shadow-purple-100/60"
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-purple-500">
                {card.label}
              </p>
              <p className="mt-2 text-2xl font-semibold text-purple-950">
                {card.value}
              </p>
              <p className="mt-1 text-xs text-slate-500">{card.hint}</p>
            </article>
          ))}
        </section>
      ) : null}

      <section>
        <div className="flex flex-col gap-3 border-b border-purple-100 pb-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-purple-400">
              SÖZLEŞMELERİM
            </p>
            <h2 className="mt-2 text-2xl font-semibold text-purple-950">
              Sözleşmelerinizi hazırlayın, yönetin ve imzaya gönderin
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-slate-600">
              Sözleşme şablonlarınızı seçip müşterilerinize güvenle iletin.
              Her sözleşme benzersiz işlem ID&apos;si ile takip edilir.
            </p>
          </div>
        </div>
      </section>

      <section>
        <div className="rounded-3xl border border-purple-100 bg-white p-6 shadow-lg shadow-purple-100/60">
          <h3 className="text-lg font-semibold text-purple-950">
            Sözleşme hazırla
          </h3>
          <p className="mb-6 mt-1 text-sm text-slate-500">
            Sözleşmeler güvenli şekilde saklanır. İmza süreci başlatıldığında
            müşteri e-posta veya SMS ile bilgilendirilir.
          </p>
          <UploadDocumentForm customers={customers} />
        </div>
      </section>

      <section className="rounded-3xl border border-purple-100 bg-white p-6 shadow-lg shadow-purple-100/60">
        <h3 className="text-lg font-semibold text-purple-950">
          Sözleşme listesi
        </h3>
        <p className="mt-1 text-sm text-slate-500">
          Her sözleşmenin durumunu, işlem ID&apos;sini ve imza doğrulama
          yöntemini buradan takip edin.
        </p>

        <div className="mt-6 overflow-x-auto">
          <table className="min-w-full divide-y divide-purple-100 text-sm">
            <thead className="bg-purple-50/60 text-left text-xs font-semibold uppercase tracking-wide text-purple-500">
              <tr>
                <th className="px-4 py-3">Sözleşme</th>
                <th className="px-4 py-3">Müşteri</th>
                {isAdmin ? <th className="px-4 py-3">Danışman</th> : null}
                <th className="px-4 py-3">Durum</th>
                <th className="px-4 py-3">İşlem ID</th>
                <th className="px-4 py-3 text-center">İmzaya Gönder</th>
                <th className="px-4 py-3 text-center">İşlemler</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-purple-50 text-slate-700">
              {documents.length === 0 ? (
                <tr>
                  <td
                    colSpan={isAdmin ? 7 : 6}
                    className="px-4 py-10 text-center text-sm text-slate-500"
                  >
                    Henüz oluşturulmuş sözleşme bulunmuyor.
                  </td>
                </tr>
              ) : (
                documents.map((document) => {
                  const request = document.signature_requests?.[0] ?? null
                  const signedUrl = signedUrlMap.get(document.id) ?? null
                  const badgeClass =
                    statusBadgeStyles[document.status] ??
                    statusBadgeStyles.draft

                  return (
                    <tr key={document.id} className="hover:bg-purple-50/40">
                      <td className="px-4 py-4">
                        <div className="font-medium text-purple-900">
                          {document.title}
                        </div>
                        <div className="text-xs text-slate-500">
                          {document.created_at
                            ? new Date(
                                document.created_at
                              ).toLocaleDateString('tr-TR')
                            : '-'}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        {document.customers
                          ? `${document.customers.first_name} ${document.customers.last_name}`
                          : 'Tanımlı değil'}
                      </td>
                      {isAdmin ? (
                        <td className="px-4 py-4 text-xs text-slate-500">
                          <div className="font-semibold text-purple-900">
                            {document.profiles?.full_name ?? '—'}
                          </div>
                          <div>{document.profiles?.email ?? ''}</div>
                        </td>
                      ) : null}
                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${badgeClass}`}
                        >
                          {document.status === 'signed'
                            ? 'İmzalandı'
                            : document.status === 'pending'
                            ? 'Bekliyor'
                            : 'Taslak'}
                        </span>
                        {request?.completed_at ? (
                          <div className="mt-1 text-xs text-emerald-600">
                            Tamamlandı:{' '}
                            {new Date(request.completed_at).toLocaleString(
                              'tr-TR'
                            )}
                          </div>
                        ) : null}
                      </td>
                      <td className="px-4 py-4 text-xs font-mono text-slate-500">
                        {request ? request.request_token : '—'}
                      </td>
                      <td className="px-4 py-4">
                        {document.status === 'signed' ? (
                          <span className="text-xs text-emerald-600">
                            Süreç tamamlandı
                          </span>
                        ) : (
                          <form
                            action={sendDocumentForSignatureAction}
                            className="flex flex-col gap-2 text-xs"
                          >
                            <input
                              type="hidden"
                              name="document_id"
                              value={document.id}
                            />
                            <select
                              name="verification_method"
                              className="rounded-full border border-purple-200 px-3 py-1 text-xs text-purple-700 outline-none transition focus:border-purple-400"
                              defaultValue={
                                request?.verification_method ?? 'email'
                              }
                            >
                              <option value="email">E-posta doğrulaması</option>
                              <option value="sms">SMS doğrulaması</option>
                            </select>
                            <button
                              type="submit"
                              className="rounded-full bg-purple-600 px-3 py-1 text-xs font-semibold text-white shadow shadow-purple-200/60 transition hover:bg-purple-700"
                            >
                              İmzaya Gönder
                            </button>
                          </form>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex flex-col items-center gap-2 text-xs">
                          {signedUrl ? (
                            <a
                              href={signedUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center rounded-full border border-purple-200 px-3 py-1 font-semibold text-purple-700 transition hover:bg-purple-50"
                            >
                              Görüntüle
                            </a>
                          ) : (
                            <span className="text-slate-400">
                              Dosya bulunamadı
                            </span>
                          )}
                          {isAdmin ? (
                            <form action={deleteDocumentAction}>
                              <input
                                type="hidden"
                                name="document_id"
                                value={document.id}
                              />
                              <button
                                type="submit"
                                className="inline-flex items-center rounded-full bg-red-100 px-3 py-1 font-semibold text-red-600 transition hover:bg-red-200"
                              >
                                Sil
                              </button>
                            </form>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

