'use client'

import { useFormStatus } from 'react-dom'
import { upsertRegionAction } from '@/app/actions'
import type { LocationSelection } from '@/lib/data/turkey-locations'
import { RegionSelectFields } from './region-select-fields'

type RegionUpdateFormProps = {
  regionId?: string
  initialValues?: LocationSelection
}

const SubmitButton = ({ label }: { label: string }) => {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      className="rounded-[18px] bg-gradient-to-r from-[#6c1dff] to-[#b517ff] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-purple-500/40 transition hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-70"
      disabled={pending}
    >
      {pending ? 'Guncelleniyor...' : label}
    </button>
  )
}

export function RegionUpdateForm({ regionId, initialValues }: RegionUpdateFormProps) {
  return (
    <form
      action={upsertRegionAction}
      className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      <input type="hidden" name="region_id" value={regionId ?? ''} />
      <RegionSelectFields initialValues={initialValues} />
      <div className="flex flex-col justify-end">
        <SubmitButton label="Profili Guncelle" />
      </div>
    </form>
  )
}
