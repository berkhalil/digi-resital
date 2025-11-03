'use client'

import { useState } from 'react'
import Link from 'next/link'
import { deleteCustomerAction } from '@/app/actions'
import type { CustomerListItem } from '@/types/customers'

type CustomerCardGridProps = {
  customers: CustomerListItem[]
  showAgreements?: boolean
  canDelete?: boolean
}

const statusLabels: Record<string, string> = {
  signed: 'İmzalandı',
  pending: 'İmzaya gönderildi',
  draft: 'Taslak',
}

export default function CustomerCardGrid({
  customers,
  showAgreements = false,
  canDelete = true,
}: CustomerCardGridProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null)

  if (customers.length === 0) {
    return (
      <p className="mt-6 rounded-2xl border border-purple-100 bg-purple-50/60 py-10 text-center text-sm text-slate-500">
        Henüz müşteri eklenmemiş.
      </p>
    )
  }

  const handleToggle = (id: string) => {
    setExpandedId((previous) => (previous === id ? null : id))
  }

  return (
    <div className="mt-6 grid gap-4 md:grid-cols-2">
      {customers.map((customer) => {
        const isExpanded = expandedId === customer.id
        const agreements = showAgreements ? customer.documents ?? [] : []

        return (
          <article
            key={customer.id}
            className={`flex flex-col gap-4 rounded-2xl border border-purple-100 bg-gradient-to-br from-white via-white to-purple-50 p-5 text-sm shadow shadow-purple-100/60 transition focus-within:border-purple-300 focus-within:shadow-purple-200/80 md:flex-row md:items-start md:justify-between ${
              isExpanded ? 'border-purple-300 bg-purple-50/80' : ''
            }`}
          >
            <div className="flex-1">
              <button
                type="button"
                onClick={() => handleToggle(customer.id)}
                className="w-full text-left"
                aria-expanded={isExpanded}
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h4 className="text-lg font-semibold text-purple-900">
                      {customer.first_name} {customer.last_name}
                    </h4>
                    <p className="text-sm text-slate-600">
                      Telefon: {customer.phone ?? 'Bilgi yok'}
                    </p>
                  </div>
                  <span className="text-xs font-semibold uppercase tracking-wide text-purple-500">
                    {isExpanded ? 'Detayı gizle' : 'Detayı göster'}
                  </span>
                </div>

                {isExpanded ? (
                  <div className="mt-4 space-y-4 text-xs text-slate-600">
                    <div className="space-y-2">
                      <p>
                        <span className="font-semibold text-purple-700">
                          TC Kimlik:
                        </span>{' '}
                        {customer.national_id}
                      </p>
                      <p>
                        <span className="font-semibold text-purple-700">
                          E-posta:
                        </span>{' '}
                        {customer.email ?? 'Bilgi yok'}
                      </p>
                      <p>
                        <span className="font-semibold text-purple-700">
                          Konum:
                        </span>{' '}
                        {customer.city ?? '-'} / {customer.district ?? '-'}
                        {customer.postal_code ? ` (${customer.postal_code})` : ''}
                      </p>
                      {customer.address ? (
                        <p>
                          <span className="font-semibold text-purple-700">
                            Adres:
                          </span>{' '}
                          {customer.address}
                        </p>
                      ) : null}
                      <p>
                        <span className="font-semibold text-purple-700">
                          Oluşturulma:
                        </span>{' '}
                        {customer.created_at
                          ? new Date(customer.created_at).toLocaleString('tr-TR')
                          : '-'}
                      </p>
                    </div>

                    {showAgreements ? (
                      <div className="rounded-2xl border border-purple-100 bg-white/70 p-4">
                        <h5 className="text-xs font-semibold uppercase tracking-wide text-purple-600">
                          Anlaşmalar
                        </h5>
                        {agreements.length === 0 ? (
                          <p className="mt-2 text-xs text-slate-500">
                            Bu müşteri için kayıtlı anlaşma bulunmuyor.
                          </p>
                        ) : (
                          <ul className="mt-3 space-y-2 text-xs text-slate-600">
                            {agreements.map((agreement) => (
                              <li
                                key={agreement.id}
                                className="rounded-xl border border-purple-100 bg-purple-50/70 px-3 py-2"
                              >
                                <p className="font-semibold text-purple-800">
                                  {agreement.title}
                                </p>
                                <p className="text-[11px] uppercase tracking-wide text-purple-500">
                                  {statusLabels[agreement.status] ??
                                    statusLabels.draft}
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  {agreement.created_at
                                    ? new Date(
                                        agreement.created_at
                                      ).toLocaleString('tr-TR')
                                    : '-'}
                                </p>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </button>
            </div>

            <div className="flex items-center gap-3 self-end md:flex-col md:items-end md:gap-2 md:self-start">
              <Link
                href={`/customers/${customer.id}`}
                className="inline-flex items-center rounded-full bg-purple-600 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-purple-700"
              >
                Düzenle
              </Link>
              {canDelete ? (
                <form action={deleteCustomerAction}>
                  <input type="hidden" name="customer_id" value={customer.id} />
                  <button
                    type="submit"
                    className="inline-flex items-center rounded-full bg-red-100 px-4 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-200"
                  >
                    Sil
                  </button>
                </form>
              ) : null}
            </div>
          </article>
        )
      })}
    </div>
  )
}

