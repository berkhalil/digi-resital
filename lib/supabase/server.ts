import { cookies } from 'next/headers'
import { createServerClient } from '@supabase/ssr'
import type { Database } from '@/types/supabase'

type CookieValue = { value?: unknown } | string | undefined

type CookieRecord = {
  name: string
  value: string
}

type CookieOptions = {
  domain?: string
  expires?: Date | number | string
  httpOnly?: boolean
  maxAge?: number
  path?: string
  priority?: 'low' | 'medium' | 'high'
  sameSite?: true | 'strict' | 'lax' | 'none'
  secure?: boolean
}

type ReadonlyCookieStore = {
  get(name: string): CookieValue
  getAll(): CookieRecord[]
}

type MutableCookieStore = ReadonlyCookieStore & {
  set(
    name: string,
    value: string,
    options?: CookieOptions
  ): void | Promise<void>
  set(
    options: { name: string; value: string } & CookieOptions
  ): void | Promise<void>
  delete(name: string): void | Promise<void>
  delete(
    options: { name: string } & Partial<CookieOptions>
  ): void | Promise<void>
}

const isReadonlyCookieStore = (store: unknown): store is ReadonlyCookieStore => {
  return (
    typeof store === 'object' &&
    store !== null &&
    typeof (store as ReadonlyCookieStore).get === 'function' &&
    typeof (store as ReadonlyCookieStore).getAll === 'function'
  )
}

const isMutableCookieStore = (store: unknown): store is MutableCookieStore => {
  return (
    isReadonlyCookieStore(store) &&
    typeof (store as MutableCookieStore).set === 'function' &&
    typeof (store as MutableCookieStore).delete === 'function'
  )
}

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL
const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  process.env.SUPABASE_ANON_KEY ??
  process.env.SUPABASE_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Supabase URL veya anonim anahtar tanimli degil. Ortam degiskenlerini kontrol edin.'
  )
}

const normalizeCookieValue = (cookie: CookieValue): string | undefined => {
  if (!cookie) return undefined
  if (typeof cookie === 'string') return cookie
  const value = cookie?.value
  if (typeof value === 'string') {
    return value
  }
  return undefined
}

const getCookieStore = async () => {
  try {
    return await cookies()
  } catch {
    return undefined
  }
}

const createCookieAdapter = async (mutable: boolean) => {
  const cookieStore = await getCookieStore()

  const get = (name: string): string | undefined => {
    if (isReadonlyCookieStore(cookieStore)) {
      return normalizeCookieValue(cookieStore.get(name))
    }

    return undefined
  }

  const getAll = () => {
    if (isReadonlyCookieStore(cookieStore)) {
      return cookieStore
        .getAll()
        .map(({ name, value }) => ({ name, value }))
    }

    return [] as CookieRecord[]
  }

  const set = async (
    name: string,
    value: string,
    options?: CookieOptions
  ) => {
    if (!mutable) return
    if (isMutableCookieStore(cookieStore)) {
      try {
        await cookieStore.set({ name, value, ...options })
      } catch {
        await cookieStore.set(name, value, options)
      }
    }
  }

  const remove = async (name: string, options?: CookieOptions) => {
    if (!mutable) return
    if (isMutableCookieStore(cookieStore)) {
      try {
        await cookieStore.delete({ name, ...options })
      } catch {
        await cookieStore.delete(name)
      }
    }
  }

  return { get, getAll, set, remove }
}

const createClient = async (mutable: boolean) => {
  const cookieAdapter = await createCookieAdapter(mutable)

  return createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
    cookies: cookieAdapter,
  })
}

export const createSupabaseServerComponentClient = async () => {
  return createClient(false)
}

export const createSupabaseServerActionClient = async () => {
  return createClient(true)
}
