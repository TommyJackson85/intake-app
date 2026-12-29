import { NextResponse } from 'next/server'
import { requireStaffUser } from '@/lib/server/requireStaff'
import { loadFirmMatter, splitMatterFilePatch } from '@/lib/server/liveMatterAccess'
import { logAuditEvent } from '@/lib/auditLog'
import { closedAtForStatus, parseMatterFilePatch } from '@/lib/liveMatterFile'

export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const staff = await requireStaffUser()
    if ('error' in staff) return staff.error

    const { id } = await ctx.params
    if (!id) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const { supabase, matter, error } = await loadFirmMatter(staff.firmId, id)
    if (error) {
      console.error('[matter file] load error', error)
      return NextResponse.json({ error: 'Failed to load matter' }, { status: 500 })
    }
    if (!matter) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const [{ data: notes, error: notesError }, { data: tasks, error: tasksError }] = await Promise.all([
      supabase
        .from('matter_notes')
        .select('id, body, created_at, created_by_user_id')
        .eq('firm_id', staff.firmId)
        .eq('matter_id', id)
        .order('created_at', { ascending: false }),
      supabase
        .from('matter_tasks')
        .select('id, title, status, completed_at, created_at')
        .eq('firm_id', staff.firmId)
        .eq('matter_id', id)
        .order('created_at', { ascending: false }),
    ])

    if (notesError || tasksError) {
      console.error('[matter file] related load error', notesError || tasksError)
      return NextResponse.json({ error: 'Failed to load matter file' }, { status: 500 })
    }

    return NextResponse.json({ matter, notes: notes || [], tasks: tasks || [] })
  } catch (e) {
    console.error('[matter file] error', e)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const staff = await requireStaffUser()
    if ('error' in staff) return staff.error

    const { id } = await ctx.params
    if (!id) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const parsed = parseMatterFilePatch(await request.json().catch(() => null))
    if (parsed.error) return NextResponse.json({ error: parsed.error }, { status: 400 })

    const { supabase, matter, error } = await loadFirmMatter(staff.firmId, id)
    if (error) {
      console.error('[matter file] load error', error)
      return NextResponse.json({ error: 'Failed to load matter' }, { status: 500 })
    }
    if (!matter) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    if (matter.archived_at) {
      return NextResponse.json({ error: 'Restore this matter before editing the file.' }, { status: 409 })
    }

    const { matterPatch, detailPatch } = splitMatterFilePatch(parsed.patch)
    const update = {
      ...matterPatch,
      updated_at: new Date().toISOString(),
      ...('status' in parsed.patch
        ? { closed_at: closedAtForStatus(parsed.patch.status, matter.closed_at, new Date()) }
        : {}),
    }

    const { data: updated, error: updateError } = await supabase
      .from('matters')
      .update(update)
      .eq('id', id)
      .eq('firm_id', staff.firmId)
      .is('archived_at', null)
      .select('id')
      .maybeSingle()

    if (updateError) {
      console.error('[matter file] update error', updateError)
      return NextResponse.json({ error: 'Failed to save matter file' }, { status: 500 })
    }
    if (!updated) return NextResponse.json({ error: 'Restore this matter before editing the file.' }, { status: 409 })

    if (Object.keys(detailPatch).length > 0) {
      const { error: detailsError } = await supabase.from('matter_file_details').upsert({
        matter_id: id,
        firm_id: staff.firmId,
        ...detailPatch,
        updated_at: new Date().toISOString(),
      })
      if (detailsError) {
        console.error('[matter file] details update error', detailsError)
        return NextResponse.json({ error: 'Failed to save matter file' }, { status: 500 })
      }
    }

    const reloaded = await loadFirmMatter(staff.firmId, id)
    if (reloaded.error || !reloaded.matter) {
      return NextResponse.json({ error: 'Failed to load matter file' }, { status: 500 })
    }

    await logAuditEvent(staff.firmId, staff.current.authUser.id, 'matter_file_updated', 'matter', id)

    return NextResponse.json({ success: true, matter: reloaded.matter })
  } catch (e) {
    console.error('[matter file] update error', e)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
