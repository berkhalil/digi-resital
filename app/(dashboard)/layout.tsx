import { ReactNode } from 'react'
import { redirect } from 'next/navigation'
import { createSupabaseServerComponentClient } from '@/lib/supabase/server'
import { createSupabaseServiceRoleClient } from '@/lib/supabase/service'
import Sidebar from '@/components/dashboard/sidebar'
import MobileNav from '@/components/dashboard/mobile-nav'

type DashboardLayoutProps = {
  children: ReactNode
}

const ADMIN_EMAILS = new Set(['berkhalil1985@gmail.com'])

export const dynamic = 'force-dynamic'

export default async function DashboardLayout({
  children,
}: DashboardLayoutProps) {
  const supabase = await createSupabaseServerComponentClient()
  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (!session) {
    redirect('/login')
  }

  const inferredFullName =
    (session.user.user_metadata?.full_name as string | undefined) ??
    session.user.email?.split('@')[0] ??
    'Kullanici'

  const serviceSupabase = createSupabaseServiceRoleClient()

  let { data: profile } = await supabase
    .from('profiles')
    .select('full_name, role, email')
    .eq('id', session.user.id)
    .maybeSingle()

  const targetRole = ADMIN_EMAILS.has(
    (session.user.email ?? '').toLowerCase()
  )
    ? 'admin'
    : 'agent'

  if (!profile) {
    const {
      data: newProfile,
      error: profileUpsertError,
    } = await serviceSupabase
      .from('profiles')
      .upsert({
        id: session.user.id,
        email: session.user.email,
        full_name: inferredFullName,
        role: targetRole,
      })
      .select('full_name, role, email')
      .maybeSingle()

    if (profileUpsertError) {
      console.error('Profile upsert failed', profileUpsertError)
    }

    profile = newProfile ?? {
      full_name: inferredFullName,
      role: targetRole,
      email: session.user.email ?? null,
    }
  } else {
    const needsRoleUpdate = profile.role !== targetRole
    const needsNameUpdate =
      !profile.full_name && inferredFullName !== 'Kullanici'

    if (needsRoleUpdate || needsNameUpdate) {
      const { data: updatedProfile, error: updateError } =
        await serviceSupabase
          .from('profiles')
          .update({
            role: needsRoleUpdate ? targetRole : profile.role,
            full_name: needsNameUpdate
              ? inferredFullName
              : profile.full_name ?? inferredFullName,
            email: profile.email ?? session.user.email,
          })
          .eq('id', session.user.id)
          .select('full_name, role, email')
          .maybeSingle()

      if (updateError) {
        console.error('Profile update failed', updateError)
      } else if (updatedProfile) {
        profile = updatedProfile
      } else {
        profile = {
          ...profile,
          role: needsRoleUpdate ? targetRole : profile.role,
          full_name:
            needsNameUpdate && inferredFullName
              ? inferredFullName
              : profile.full_name ?? inferredFullName,
        }
      }
    }
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar
        role={profile?.role ?? 'agent'}
        fullName={profile?.full_name ?? inferredFullName}
        email={profile?.email ?? session.user.email ?? undefined}
      />
      <div className="flex flex-1 flex-col">
        <MobileNav
          role={profile?.role ?? 'agent'}
          fullName={profile?.full_name ?? inferredFullName}
          email={profile?.email ?? session.user.email ?? undefined}
        />
        <main className="flex-1 overflow-y-auto px-6 py-8 lg:px-10">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  )
}


