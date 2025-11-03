import { createBrowserClient, type SupabaseClient } from '@supabase/ssr'
import type { Database } from '@/types/supabase'

let browserClient: SupabaseClient<Database> | null = null

export const createSupabaseBrowserClient = () => {
  if (!browserClient) {
    const supabaseUrl =
      process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    if (!supabaseUrl || !supabaseAnonKey) {
      throw new Error(
        'Supabase URL veya anonim anahtar tanimli degil. Ortam degiskenlerini kontrol edin.'
      )
    }

    browserClient = createBrowserClient<Database>(supabaseUrl, supabaseAnonKey)
  }

  return browserClient
}
