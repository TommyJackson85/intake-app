import { NextResponse } from 'next/server'
import { requireStaffUser } from '@/lib/server/requireStaff'
import { loadFirmMatter } from '@/lib/server/liveMatterAccess'
import { logAuditEvent } from '@/lib/auditLog'
import { noteBodyError } from '@/lib/liveMatterFile'

export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const staff = await requireStaffUser()
    if ('error' in staff) return staff.error

    const { id } = await ctx.params
    if (!id) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const body = await request.json().catch(() => null)
    const noteError = noteBodyError(body?.body)
    if (noteError) return NextResponse.json({ error: noteError }, { status: 400 })

    const { supabase, matter, error } = await loadFirmMatter(staff.firmId, id)
    if (error) return NextResponse.json({ error: 'Failed to load matter' }, { status: 500 })
    if (!matter) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    if (matter.archived_at) {
      return NextResponse.json({ error: 'Restore this matter before adding a note.' }, { status: 409 })
    }

    const { data: note, error: insertError } = await supabase
      .from('matter_notes')
      .insert({
        firm_id: staff.firmId,
        matter_id: id,
        body: String(body.body).trim(),
        created_by_user_id: staff.current.profile.id,
      })
      .select('id, body, created_at, created_by_user_id')
      .single()

    if (insertError || !note) {
      console.error('[matter notes] insert error', insertError)
      return NextResponse.json({ error: 'Failed to save note' }, { status: 500 })
    }

    await logAuditEvent(staff.firmId, staff.current.authUser.id, 'matter_note_added', 'matter', id)
    return NextResponse.json({ success: true, note })
  } catch (e) {
    console.error('[matter notes] error', e)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
