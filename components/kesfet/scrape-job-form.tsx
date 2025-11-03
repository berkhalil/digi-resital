'use client'

import { useFormStatus } from 'react-dom'
import { enqueueScrapeJobAction } from '@/app/actions'
import type { LocationSelection } from '@/lib/data/turkey-locations'
import { RegionSelectFields } from './region-select-fields'

type ScrapeJobFormProps = {
  regionId?: string | null
  initialValues?: LocationSelection
}

const SubmitButton = ({ label }: { label: string }) => {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      className="inline-flex items-center justify-center rounded-[16px] bg-gradient-to-r from-[#ffd000] to-[#ff6200] px-4 py-2 text-sm font-semibold text-purple-950 shadow-lg shadow-amber-500/40 transition hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-70"
      disabled={pending}
    >
      {pending ? 'Kaydediliyor...' : label}
    </button>
  )
}

export function ScrapeJobForm({ regionId, initialValues }: ScrapeJobFormProps) {
  return (
    <form
      action={enqueueScrapeJobAction}
      className="mt-4 grid gap-3 rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur"
    >
      <input type="hidden" name="region_id" value={regionId ?? ''} />
      <div className="grid gap-3 sm:grid-cols-3">
        <RegionSelectFields initialValues={initialValues} />
      </div>
      <SubmitButton label="Yeni Gorev Olustur" />
    </form>
  )
}
