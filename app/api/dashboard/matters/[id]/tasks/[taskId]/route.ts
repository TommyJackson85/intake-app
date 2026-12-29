import { NextResponse } from 'next/server'
import { requireStaffUser } from '@/lib/server/requireStaff'
import { loadFirmMatter } from '@/lib/server/liveMatterAccess'
import { isLiveMatterTaskStatus } from '@/lib/liveMatterFile'

export async function PATCH(request: Request, ctx: { params: Promise<{ id: string; taskId: string }> }) {
  try {
    const staff = await requireStaffUser()
    if ('error' in staff) return staff.error

    const { id, taskId } = await ctx.params
    if (!id || !taskId) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const body = await request.json().catch(() => null)
    const status = typeof body?.status === 'string' ? body.status : ''
    if (!isLiveMatterTaskStatus(status)) {
      return NextResponse.json({ error: 'Choose not started, in progress, or completed.' }, { status: 400 })
    }

    const { supabase, matter, error } = await loadFirmMatter(staff.firmId, id)
    if (error) return NextResponse.json({ error: 'Failed to load matter' }, { status: 500 })
    if (!matter) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    if (matter.archived_at) {
      return NextResponse.json({ error: 'Restore this matter before updating a task.' }, { status: 409 })
    }

    const { data: task, error: updateError } = await supabase
      .from('matter_tasks')
      .update({
        status,
        completed_at: status === 'completed' ? new Date().toISOString() : null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', taskId)
      .eq('matter_id', id)
      .eq('firm_id', staff.firmId)
      .select('id, title, status, completed_at, created_at')
      .maybeSingle()

    if (updateError) {
      console.error('[matter tasks] update error', updateError)
      return NextResponse.json({ error: 'Failed to update task' }, { status: 500 })
    }
    if (!task) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    return NextResponse.json({ success: true, task })
  } catch (e) {
    console.error('[matter tasks] update error', e)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
