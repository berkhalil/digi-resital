import Image from 'next/image'
import Link from 'next/link'
import type { ReactElement } from 'react'
import { notFound } from 'next/navigation'
import { createSupabaseServiceRoleClient } from '@/lib/supabase/service'

export const dynamic = 'force-dynamic'
export const revalidate = 0

type ProfileRecord = {
  id: string
  full_name: string | null
  headline: string | null
  bio: string | null
  phone: string | null
  email: string | null
  whatsapp: string | null
  instagram: string | null
  facebook: string | null
  twitter: string | null
  linkedin: string | null
  website: string | null
  expertise_tags: string[] | null
  cover_image_url: string | null
  avatar_url: string | null
  slug: string | null
}

type RegionRecord = {
  city: string
  district: string
  neighborhood: string | null
}

type ReportRecord = {
  id: string
  title: string
  summary: string | null
  pdf_path: string | null
  delivered_at: string | null
}

const formatDate = (value: string | null) => {
  if (!value) return '-'
  return new Date(value).toLocaleDateString('tr-TR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
}

const supabaseBaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL ?? null

const storageUrl = supabaseBaseUrl
  ? `${supabaseBaseUrl.replace(/\/$/, '')}/storage/v1/object/public`
  : null

const buildStorageUrl = (path: string | null) => {
  if (!path || !storageUrl) return null
  return `${storageUrl}/reports/${path.replace(/^reports\//, '')}`
}

const splitBio = (bio: string | null) => {
  if (!bio) return []
  return bio.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
}

const sanitizePhone = (value: string | null) => {
  if (!value) return null
  let digits = value.replace(/[^\d+]/g, '')
  if (!digits) return null
  if (digits.startsWith('00')) {
    digits = `+${digits.slice(2)}`
  }
  if (!digits.startsWith('+')) {
    if (digits.length === 10 && digits.startsWith('5')) {
      digits = `+90${digits}`
    } else if (digits.length === 11 && digits.startsWith('0')) {
      digits = `+90${digits.slice(1)}`
    } else {
      digits = `+${digits}`
    }
  }
  return digits
}

const buildTelHref = (value: string | null) => {
  const normalized = sanitizePhone(value)
  return normalized ? `tel:${normalized}` : null
}

const buildWhatsAppLink = (value: string | null) => {
  const normalized = sanitizePhone(value)
  return normalized ? `https://wa.me/${normalized.replace('+', '')}` : null
}

const toLinkSafe = (value: string | null) => {
  if (!value) return null
  const trimmed = value.trim()
  if (!trimmed) return null
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed
  }
  return `https://${trimmed.replace(/^\/+/, '')}`
}

const buildSocialLink = (value: string | null, baseUrl: string) => {
  if (!value) return null
  let trimmed = value.trim()
  if (!trimmed) return null
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed
  }
  trimmed = trimmed.replace(/^@/, '')
  return `${baseUrl}${trimmed}`
}

const stripProtocol = (value: string | null) => {
  if (!value) return 'Belirtilmedi'
  return value.replace(/^https?:\/\/(www\.)?/i, '')
}

const normalizeField = (value: string | null | undefined) => {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

type IconProps = {
  className?: string
}

const PhoneIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <defs>
      <linearGradient id="phoneGradient" x1="6" y1="2" x2="18" y2="22" gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#f8fafc" />
        <stop offset="0.5" stopColor="#dce4f7" />
        <stop offset="1" stopColor="#94a3b8" />
      </linearGradient>
    </defs>
    <path
      d="M15 2H9a2 2 0 00-2 2v16a2 2 0 002 2h6a2 2 0 002-2V4a2 2 0 00-2-2zm0 15H9v-1h6v1zm0-3H9V5h6v9z"
      fill="url(#phoneGradient)"
    />
  </svg>
)

const WhatsAppIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <defs>
      <linearGradient id="whatsGradient" x1="6" y1="3" x2="19" y2="21" gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#ecfdf5" />
        <stop offset="0.5" stopColor="#a7f3d0" />
        <stop offset="1" stopColor="#10b981" />
      </linearGradient>
    </defs>
    <path
      d="M12 2a9 9 0 00-7.8 13.4L3 21l5.8-1.8A9 9 0 1012 2zm4.7 10.3c-.1.2-.6.6-1.2.9-.2.1-.4.2-.6.2-.2 0-.3 0-.5-.1-.1-.1-.3-.2-.6-.3l-.4-.2c-.3-.2-.6-.4-.9-.7-.3-.3-.6-.6-.8-.9-.2-.3-.3-.6-.5-.9l-.2-.4c0-.3-.1-.5 0-.7 0-.2.1-.4.2-.6.1-.1.1-.2.2-.3s.1-.2.2-.3c.1-.1.1-.2.2-.3.1-.1.2-.2.3-.2.1 0 .2-.1.3 0h.3c.1 0 .2 0 .3.2.1.2.4.6.4.7.1.2.1.3.1.4 0 .1 0 .2-.1.3 0 .1-.1.2-.2.3l-.2.3c-.1.1-.1.2 0 .4.2.4.5.8.9 1.1.4.4.8.6 1.2.7.1 0 .2 0 .3-.1.1 0 .2-.1.3-.2l.2-.3c.1-.1.2-.1.3 0l.7.4c.1.1.2.1.3.2 0 .1 0 .3-.1.4z"
      fill="url(#whatsGradient)"
    />
  </svg>
)

const MailIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <defs>
      <linearGradient id="mailGradient" x1="5" y1="4" x2="19" y2="20" gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#e0f2fe" />
        <stop offset="0.5" stopColor="#a5b4fc" />
        <stop offset="1" stopColor="#6366f1" />
      </linearGradient>
    </defs>
    <path
      d="M4 5.5A1.5 1.5 0 015.5 4h13A1.5 1.5 0 0120 5.5v13a1.5 1.5 0 01-1.5 1.5h-13A1.5 1.5 0 014 18.5v-13zm1.8.5l6.7 4.5 6.7-4.5H5.8zm12.4 1.6l-5.9 4a.9.9 0 01-1 0l-5.9-4v10h12.8v-10z"
      fill="url(#mailGradient)"
    />
  </svg>
)

const ShareIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <defs>
      <linearGradient id="shareGradient" x1="6" y1="5" x2="20" y2="19" gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#fef3c7" />
        <stop offset="0.5" stopColor="#fbcfe8" />
        <stop offset="1" stopColor="#ddd6fe" />
      </linearGradient>
    </defs>
    <path
      d="M18 8a3 3 0 00-2.89 2.26l-5.43 2.71a3 3 0 100 2.06l5.43 2.71A3 3 0 1016 18a3 3 0 00-.11-.79l-5.43-2.71a3 3 0 000-.98l5.43-2.71A3 3 0 1018 8z"
      fill="url(#shareGradient)"
    />
  </svg>
)

const GlobeIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <defs>
      <linearGradient id="globeGradient" x1="6" y1="3" x2="18" y2="21" gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#fef9c3" />
        <stop offset="0.5" stopColor="#fde68a" />
        <stop offset="1" stopColor="#facc15" />
      </linearGradient>
    </defs>
    <path
      d="M12 3a9 9 0 100 18 9 9 0 000-18zm6.1 8h-2.4c-.1-1.7-.6-3.3-1.3-4.6A6.6 6.6 0 0118.1 11zm-4.6 0h-3c.1-1.5.6-3 .8-3.6.1-.3.3-.7.7-.7.3 0 .6.3.7.7.2.6.7 2.1.8 3.6zm0 2c-.1 1.5-.6 3-.8 3.6-.1.3-.4.6-.7.6-.4 0-.6-.3-.7-.6-.2-.6-.7-2.1-.8-3.6h3zm-5-6c-.7 1.3-1.2 2.9-1.3 4.6H4.8a6.6 6.6 0 013.6-4.6zM4.8 13h2.4c.1 1.7.6 3.3 1.3 4.6A6.6 6.6 0 014.8 13zm9.6 4.6c.7-1.3 1.2-2.9 1.3-4.6h2.4a6.6 6.6 0 01-3.7 4.6z"
      fill="url(#globeGradient)"
    />
  </svg>
)

const InstagramIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <defs>
      <linearGradient id="instagramGradient" x1="5" y1="3" x2="19" y2="21" gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#fef3c7" />
        <stop offset="0.5" stopColor="#fbcfe8" />
        <stop offset="1" stopColor="#c4b5fd" />
      </linearGradient>
    </defs>
    <rect x="3.5" y="3.5" width="17" height="17" rx="4.5" fill="url(#instagramGradient)" />
    <circle cx="12" cy="12" r="3.5" stroke="#fff" strokeWidth="1.4" />
    <circle cx="16.2" cy="7.8" r="1.1" fill="#fff" />
  </svg>
)

const FacebookIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <defs>
      <linearGradient id="facebookGradient" x1="6" y1="3" x2="18" y2="21" gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#eff6ff" />
        <stop offset="0.5" stopColor="#bfdbfe" />
        <stop offset="1" stopColor="#60a5fa" />
      </linearGradient>
    </defs>
    <rect x="3.5" y="3.5" width="17" height="17" rx="4" fill="url(#facebookGradient)" />
    <path
      d="M13.5 19h-2.8v-6H9v-2.4h1.7v-1.7c0-1.8 1-2.9 2.7-2.9.8 0 1.3.1 1.6.1v2.1h-1c-.8 0-1 .4-1 1v1.4h2.1L14.8 13h-1.8v6z"
      fill="#fff"
    />
  </svg>
)

const TwitterIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <defs>
      <linearGradient id="twitterGradient" x1="5" y1="4" x2="20" y2="20" gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#e0f2fe" />
        <stop offset="0.5" stopColor="#bae6fd" />
        <stop offset="1" stopColor="#7dd3fc" />
      </linearGradient>
    </defs>
    <rect x="3.5" y="3.5" width="17" height="17" rx="4" fill="url(#twitterGradient)" />
    <path
      d="M17.8 9.2a3.8 3.8 0 01-1.1.3 2 2 0 00.9-1.1 3.9 3.9 0 01-1.2.5 2 2 0 00-3.4 1.4c0 .2 0 .4.1.6a5.7 5.7 0 01-4.1-2 2 2 0 00.6 2.7 2 2 0 01-.9-.2v.1a2 2 0 001.6 2 2 2 0 01-.5.1h-.4a2 2 0 001.9 1.4 4 4 0 01-2.9.8 5.7 5.7 0 003.1.9c3.7 0 5.8-3.1 5.8-5.8v-.3a4 4 0 001-.9z"
      fill="#fff"
    />
  </svg>
)

const LinkedInIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <defs>
      <linearGradient id="linkedinGradient" x1="6" y1="3" x2="18" y2="21" gradientUnits="userSpaceOnUse">
        <**** End Patch to=functions.apply_patch  Apologies for the confusion. Let's start over with a clean slate for the `/app/p/[slug]/page.tsx` file. Below is a brand-new version that rewrites the entire public profile page from scratch, ensures correct TypeScript/Next.js syntax, and incorporates the requested pastel/white design and social/contact sections. Please replace the existing file with this content (for example by using your editor's "Paste Replace" or `cat <<EOF > ...`):```
