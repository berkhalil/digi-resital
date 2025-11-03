import type { NextConfig } from 'next'

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL ?? null

let remotePatterns: NextConfig['images']['remotePatterns'] = []

if (supabaseUrl) {
  try {
    const { hostname } = new URL(supabaseUrl)
    remotePatterns = [
      {
        protocol: 'https',
        hostname,
        pathname: '/storage/v1/object/public/**',
      },
    ]
  } catch {
    // ignore parse errors; fall back to empty patterns
  }
}

const nextConfig: NextConfig = {
  images: {
    remotePatterns,
  },
}

export default nextConfig
