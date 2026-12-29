import { NextResponse } from 'next/server'
import { requireStaffUser } from '@/lib/server/requireStaff'
import { loadFirmMatter } from '@/lib/server/liveMatterAccess'
import { logAuditEvent } from '@/lib/auditLog'
import { taskTitleError } from '@/lib/liveMatterFile'

export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const staff = await requireStaffUser()
    if ('error' in staff) return staff.error

    const { id } = await ctx.params
    if (!id) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const body = await request.json().catch(() => null)
    const titleError = taskTitleError(body?.title)
    if (titleError) return NextResponse.json({ error: titleError }, { status: 400 })

    const { supabase, matter, error } = await loadFirmMatter(staff.firmId, id)
    if (error) return NextResponse.json({ error: 'Failed to load matter' }, { status: 500 })
    if (!matter) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    if (matter.archived_at) {
      return NextResponse.json({ error: 'Restore this matter before adding a task.' }, { status: 409 })
    }

    const { data: task, error: insertError } = await supabase
      .from('matter_tasks')
      .insert({
        firm_id: staff.firmId,
        matter_id: id,
        title: String(body.title).trim(),
        status: 'not_started',
        created_by_user_id: staff.current.profile.id,
      })
      .select('id, title, status, completed_at, created_at')
      .single()

    if (insertError || !task) {
      console.error('[matter tasks] insert error', insertError)
      return NextResponse.json({ error: 'Failed to save task' }, { status: 500 })
    }

    await logAuditEvent(staff.firmId, staff.current.authUser.id, 'matter_task_added', 'matter', id)
    return NextResponse.json({ success: true, task })
  } catch (e) {
    console.error('[matter tasks] error', e)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
