import { notFound } from 'next/navigation'
import Link from 'next/link'
import { createSupabaseServerComponentClient } from '@/lib/supabase/server'
import EditCustomerForm from '@/components/customers/edit-customer-form'
import { getCustomerByIdForServer } from '@/app/actions'

type CustomerPageProps = {
  params: Promise<{ id: string }>
}

type CustomerRecord = {
  id: string
  agent_id: string | null
  first_name: string
  last_name: string
  national_id: string
  email: string | null
  phone: string | null
  city: string | null
  district: string | null
  postal_code: string | null
  address: string | null
  created_at: string | null
  updated_at: string | null
}

export const dynamic = 'force-dynamic'

export default async function CustomerDetailPage(props: CustomerPageProps) {
  const { id } = await props.params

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

  const customer = (await getCustomerByIdForServer(id)) as CustomerRecord | null

  if (!customer) {
    notFound()
  }

  if (!isAdmin && customer.agent_id !== userId) {
    notFound()
  }

  const sanitizedCustomer = JSON.parse(JSON.stringify(customer)) as CustomerRecord

  return (
    <div className="space-y-6">
      <Link
        href="/customers"
        className="inline-flex items-center gap-2 rounded-full border border-purple-200 bg-purple-50 px-4 py-2 text-sm text-purple-700 transition hover:bg-purple-100"
      >
        Müşteri listesine dön
      </Link>

      <section className="rounded-3xl border border-purple-100 bg-white p-6 shadow-lg shadow-purple-100/60">
        <div className="mb-6">
          <p className="text-xs uppercase tracking-[0.3em] text-purple-400">
            MÜŞTERİ GÜNCELLE
          </p>
          <h2 className="mt-2 text-2xl font-semibold text-purple-950">
            {sanitizedCustomer.first_name} {sanitizedCustomer.last_name}
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Müşteri bilgilerini güncelleyerek imza sürecinde kullanılacak verileri güncel tutun.
          </p>
        </div>
        <EditCustomerForm customer={sanitizedCustomer} />
      </section>
    </div>
  )
}

