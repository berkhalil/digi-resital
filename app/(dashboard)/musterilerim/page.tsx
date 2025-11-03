import { createSupabaseServerComponentClient } from '@/lib/supabase/server'
import Link from 'next/link'
import CustomerCardGrid from '@/components/customers/customer-card-grid'
import type { CustomerAgreement, CustomerListItem } from '@/types/customers'

export const dynamic = 'force-dynamic'

type CustomerRecord = Omit<CustomerListItem, 'documents'> & {
  documents?: Array<{
    id: string
    title: string
    status: string
    created_at: string | null
  }>
}

const normalizeAgreements = (
  agreements: CustomerRecord['documents']
): CustomerAgreement[] => {
  if (!Array.isArray(agreements)) {
    return []
  }

  return agreements
    .map((agreement) => ({
      id: agreement.id,
      title: agreement.title,
      status: agreement.status,
      created_at: agreement.created_at,
    }))
    .sort((a, b) => {
      const aTime = a.created_at ? new Date(a.created_at).getTime() : 0
      const bTime = b.created_at ? new Date(b.created_at).getTime() : 0
      return bTime - aTime
    })
}

export default async function MusterilerimPage() {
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
    .select(
      `
        id, first_name, last_name, national_id, phone, email,
        city, district, postal_code, address, created_at,
        documents (
          id,
          title,
          status,
          created_at
        )
      `
    )
    .order('created_at', { ascending: false })

  if (!isAdmin) {
    customersQuery.eq('agent_id', userId)
  }

  const { data: customersRaw } = await customersQuery
  const customers: CustomerListItem[] = Array.isArray(customersRaw)
    ? (customersRaw as CustomerRecord[]).map((customer) => ({
        ...customer,
        documents: normalizeAgreements(customer.documents),
      }))
    : []

  return (
    <div className="space-y-10">
      <section className="rounded-3xl border border-purple-100 bg-white p-6 shadow-lg shadow-purple-100/60">
        <div className="mb-6 space-y-4">
          <p className="text-xs uppercase tracking-[0.3em] text-purple-400">
            MÜŞTERİLERİM
          </p>
          <h2 className="text-2xl font-semibold text-purple-950">
            Müşteri ve anlaşma geçmişinizi görüntüleyin
          </h2>
          <p className="text-sm text-slate-600">
            Her müşteri kartına tıklayarak iletişim bilgilerine ve o müşteriyle
            paylaşılan belgelerin durumuna tek ekrandan ulaşabilirsiniz.
          </p>
          <Link
            href="/customers"
            className="inline-flex items-center gap-2 rounded-full border border-purple-200 bg-purple-600 px-5 py-2 text-sm font-semibold text-white shadow shadow-purple-200/70 transition hover:bg-purple-700"
          >
            <span className="text-lg leading-none">+</span>
            Müşteri Ekle
          </Link>
        </div>
        <CustomerCardGrid customers={customers} showAgreements />
      </section>
    </div>
  )
}
