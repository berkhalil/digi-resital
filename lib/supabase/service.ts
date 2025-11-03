import { createClient } from '@supabase/supabase-js'

const supabaseUrl =
  process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !serviceRoleKey) {
  throw new Error(
    'Supabase service role bilgileri tanımlı değil. SUPABASE_URL ve SUPABASE_SERVICE_ROLE_KEY değişkenlerini ekleyin.'
  )
}

/**
 * Yalnızca sunucu ortamında (server actions, route handlers vb.) kullanılmalıdır.
 * İstemciye asla servis rol anahtarını sızdırmayın.
 */
export const createSupabaseServiceRoleClient = () =>
  createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  })
