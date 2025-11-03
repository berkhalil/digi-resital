import { NextRequest, NextResponse } from 'next/server'
import { createSupabaseServerComponentClient } from '@/lib/supabase/server'
import { createSupabaseServiceRoleClient } from '@/lib/supabase/service'

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const reportId = searchParams.get('id')

  if (!reportId) {
    return NextResponse.json({ error: 'Report id missing.' }, { status: 400 })
  }

  const supabase = await createSupabaseServerComponentClient()
  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const serviceSupabase = createSupabaseServiceRoleClient()
  const { data: report, error: reportError } = await serviceSupabase
    .from('reports')
    .select('id, profile_id, pdf_path')
    .eq('id', reportId)
    .maybeSingle()

  if (reportError) {
    return NextResponse.json({ error: reportError.message }, { status: 500 })
  }

  if (!report || !report.pdf_path) {
    return NextResponse.json({ error: 'Report not ready.' }, { status: 404 })
  }

  if (report.profile_id !== session.user.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { data: signed, error: signedError } = await serviceSupabase.storage
    .from('reports')
    .createSignedUrl(report.pdf_path, 60)

  if (signedError || !signed?.signedUrl) {
    return NextResponse.json(
      { error: signedError?.message ?? 'Signed url olusmadı.' },
      { status: 500 }
    )
  }

  return NextResponse.redirect(signed.signedUrl)
}
