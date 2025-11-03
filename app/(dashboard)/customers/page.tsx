import { createSupabaseServerComponentClient } from '@/lib/supabase/server'
import CreateCustomerForm from '@/components/customers/create-customer-form'
import CustomerCardGrid from '@/components/customers/customer-card-grid'
import type { CustomerListItem } from '@/types/customers'

export const dynamic = 'force-dynamic'

export default async function CustomersPage() {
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
      'id, first_name, last_name, national_id, phone, email, city, district, postal_code, address, created_at'
    )
    .order('created_at', { ascending: false })

  if (!isAdmin) {
    customersQuery.eq('agent_id', userId)
  }

  const { data: customersRaw } = await customersQuery
  const customers: CustomerListItem[] = Array.isArray(customersRaw)
    ? (customersRaw as CustomerListItem[])
    : []

  return (
    <div className="space-y-10">
      <section className="rounded-3xl border border-purple-100 bg-white p-6 shadow-lg shadow-purple-100/60">
        <div className="mb-6">
          <p className="text-xs uppercase tracking-[0.3em] text-purple-400">
            MÜŞTERİ BİLGİLERİ
          </p>
          <h2 className="mt-2 text-2xl font-semibold text-purple-950">
            Danışanlarınızı güvenle yönetin
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Belge imza süreçlerinde kullanılacak müşteri bilgilerini ekleyin,
            güncelleyin veya silin. Kişisel veriler sunucuda güvenle
            saklanır.
          </p>
        </div>
        <CreateCustomerForm />
      </section>

      <section className="rounded-3xl border border-purple-100 bg-white p-6 shadow-lg shadow-purple-100/60">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <h3 className="text-lg font-semibold text-purple-950">
              Kayıtlı müşteriler
            </h3>
            <p className="text-sm text-slate-500">
              Müşteri kartına tıklayarak bilgileri görüntüleyebilir, düzenleyebilir
              veya silebilirsiniz.
            </p>
          </div>
          <p className="rounded-full bg-purple-50 px-4 py-1 text-xs font-semibold text-purple-600">
            Toplam: {customers.length}
          </p>
        </div>

        <CustomerCardGrid customers={customers} canDelete={isAdmin} />
      </section>
    </div>
  )
}







