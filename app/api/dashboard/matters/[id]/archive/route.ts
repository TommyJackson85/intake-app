import { NextResponse } from 'next/server'
import { requireStaffUser } from '@/lib/server/requireStaff'
import { loadFirmMatter } from '@/lib/server/liveMatterAccess'
import { logAuditEvent } from '@/lib/auditLog'

export async function POST(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const staff = await requireStaffUser()
    if ('error' in staff) return staff.error

    const { id } = await ctx.params
    if (!id) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const { supabase, matter, error } = await loadFirmMatter(staff.firmId, id)
    if (error) return NextResponse.json({ error: 'Failed to load matter' }, { status: 500 })
    if (!matter) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    if (matter.archived_at) return NextResponse.json({ success: true, alreadyArchived: true })

    const { error: updateError } = await supabase
      .from('matters')
      .update({ archived_at: new Date().toISOString() })
      .eq('id', id)
      .eq('firm_id', staff.firmId)
      .is('archived_at', null)

    if (updateError) {
      console.error('[matter archive] update error', updateError)
      return NextResponse.json({ error: 'Failed to archive matter' }, { status: 500 })
    }

    await logAuditEvent(staff.firmId, staff.current.authUser.id, 'matter_archived', 'matter', id)
    return NextResponse.json({ success: true })
  } catch (e) {
    console.error('[matter archive] error', e)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
