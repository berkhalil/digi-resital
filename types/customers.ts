export type CustomerAgreement = {
  id: string
  title: string
  status: string
  created_at: string | null
}

export type CustomerListItem = {
  id: string
  first_name: string
  last_name: string
  national_id: string
  phone: string | null
  email: string | null
  city: string | null
  district: string | null
  postal_code: string | null
  address: string | null
  created_at: string | null
  documents?: CustomerAgreement[]
}
