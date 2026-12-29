import { NextResponse } from 'next/server'
import { getServerSupabase } from '@/lib/serverSupabase'
import { requireStaffUser } from '@/lib/server/requireStaff'
import { logAuditEvent } from '@/lib/auditLog'
import {
  conflictCheckBlockReason,
  conflictCheckWriteError,
} from '@/lib/liveIntakeMatter'

export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const staff = await requireStaffUser()
    if ('error' in staff) return staff.error

    const { id } = await ctx.params
    if (!id) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const body = await request.json().catch(() => null)
    const nextStatus = typeof body?.status === 'string' ? body.status.trim() : ''
    const note = typeof body?.note === 'string' ? body.note.trim() : ''

    const supabase = await getServerSupabase()
    const { data: lead, error } = await supabase
      .from('leads')
      .select('id, status, submitted_at, conflict_check_status, linked_matter_id, archived_at')
      .eq('id', id)
      .eq('firm_id', staff.firmId)
      .maybeSingle()

    if (error) {
      console.error('[conflict-check] load error', error)
      return NextResponse.json({ error: 'Failed to load intake' }, { status: 500 })
    }
    if (!lead) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const blocked = conflictCheckBlockReason(lead)
    if (blocked) return NextResponse.json({ error: blocked }, { status: 409 })

    const writeError = conflictCheckWriteError({
      currentStatus: lead.conflict_check_status,
      nextStatus,
      note,
    })
    if (writeError) return NextResponse.json({ error: writeError }, { status: 400 })

    const now = new Date().toISOString()
    const { data: updated, error: updateError } = await supabase
      .from('leads')
      .update({
        conflict_check_status: nextStatus,
        conflict_check_note: note || null,
        conflict_check_completed_at: now,
      })
      .eq('id', id)
      .eq('firm_id', staff.firmId)
      .is('linked_matter_id', null)
      .select(
        'id, status, conflict_check_status, conflict_check_note, conflict_check_completed_at, linked_client_id, linked_matter_id'
      )
      .maybeSingle()

    if (updateError) {
      console.error('[conflict-check] update error', updateError)
      return NextResponse.json({ error: 'Failed to save conflict check' }, { status: 500 })
    }
    if (!updated) {
      return NextResponse.json({ error: 'This intake is already linked to a matter.' }, { status: 409 })
    }

    await logAuditEvent(
      staff.firmId,
      staff.current.authUser.id,
      'intake_conflict_check_recorded',
      'lead',
      id,
      { status: nextStatus }
    )

    return NextResponse.json({ success: true, intake: updated })
  } catch (e) {
    console.error('[conflict-check] error', e)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
