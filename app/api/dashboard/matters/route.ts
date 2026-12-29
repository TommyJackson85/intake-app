import { NextResponse } from 'next/server'
import { getServerSupabase } from '@/lib/serverSupabase'
import { requireStaffUser } from '@/lib/server/requireStaff'
import { logAuditEvent } from '@/lib/auditLog'
import {
  buildLiveFileId,
  clientNameFromLead,
  escapeIlikeExact,
  nextLiveFileSequence,
} from '@/lib/liveIntakeMatter'
import { matterFileSeedFromIntake, transactionTypeFromMatterType } from '@/lib/liveMatterFile'

export async function GET(request: Request) {
  try {
    const staff = await requireStaffUser()
    if ('error' in staff) return staff.error

    const url = new URL(request.url)
    const archived = url.searchParams.get('scope') === 'archived'

    const supabase = await getServerSupabase()
    let query = supabase
      .from('matters')
      .select(
        'id, created_at, status, matter_type, property_address, expected_closing_date, file_id, archived_at, client:clients(id, full_name, email)'
      )
      .eq('firm_id', staff.firmId)
      .order('expected_closing_date', { ascending: true })
      .limit(50)

    if (archived) {
      query = query.not('archived_at', 'is', null)
    } else {
      query = query.is('archived_at', null).neq('status', 'closed')
    }

    const { data, error } = await query
    if (error) {
      console.error('[dashboard/matters] query error', error)
      return NextResponse.json({ error: 'Failed to load matters' }, { status: 500 })
    }

    return NextResponse.json({ matters: data || [] })
  } catch (e) {
    console.error('[dashboard/matters] error', e)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const staff = await requireStaffUser()
    if ('error' in staff) return staff.error

    const body = await request.json().catch(() => null)
    const clientEmail = typeof body?.clientEmail === 'string' ? body.clientEmail.trim() : ''
    const clientFullName = typeof body?.clientFullName === 'string' ? body.clientFullName.trim() : ''
    const clientPhone = typeof body?.clientPhone === 'string' ? body.clientPhone.trim() : ''
    const matterType = typeof body?.matterType === 'string' ? body.matterType.trim() : ''
    const propertyAddress = typeof body?.propertyAddress === 'string' ? body.propertyAddress.trim() : ''
    const closingDate = typeof body?.expectedClosingDate === 'string' ? body.expectedClosingDate.trim() : ''

    if (!clientEmail) return NextResponse.json({ error: 'Client email is required' }, { status: 400 })
    if (!matterType) return NextResponse.json({ error: 'Matter type is required' }, { status: 400 })
    if (closingDate && !/^\d{4}-\d{2}-\d{2}$/.test(closingDate)) {
      return NextResponse.json({ error: 'Closing date must be a date' }, { status: 400 })
    }

    const supabase = await getServerSupabase()
    const { data: existingClients, error: clientLookupError } = await supabase
      .from('clients')
      .select('id')
      .eq('firm_id', staff.firmId)
      .ilike('email', escapeIlikeExact(clientEmail))
      .limit(1)

    if (clientLookupError) {
      console.error('[dashboard/matters] client lookup error', clientLookupError)
      return NextResponse.json({ error: 'Failed to look up client' }, { status: 500 })
    }

    let clientId = existingClients?.[0]?.id ?? null
    if (!clientId) {
      const { data: createdClient, error: clientInsertError } = await supabase
        .from('clients')
        .insert({
          firm_id: staff.firmId,
          full_name: clientNameFromLead({ client_full_name: clientFullName, client_email: clientEmail }),
          email: clientEmail,
          phone: clientPhone || null,
          created_by_user_id: staff.current.profile.id,
        })
        .select('id')
        .single()
      if (clientInsertError || !createdClient) {
        console.error('[dashboard/matters] client insert error', clientInsertError)
        return NextResponse.json({ error: 'Failed to create client' }, { status: 500 })
      }
      clientId = createdClient.id
    }

    const now = new Date()
    const { data: fileRows, error: fileError } = await supabase
      .from('matters')
      .select('file_id')
      .eq('firm_id', staff.firmId)
      .like('file_id', `LI-${now.getUTCFullYear()}-%`)

    if (fileError) {
      console.error('[dashboard/matters] file id lookup error', fileError)
      return NextResponse.json({ error: 'Failed to allocate a file id' }, { status: 500 })
    }

    let sequence = nextLiveFileSequence(
      (fileRows || []).map((row) => row.file_id),
      now
    )
    const seed = matterFileSeedFromIntake({
      matterType,
      clientName: clientFullName || clientEmail,
      clientEmail,
      clientPhone: clientPhone || null,
      intakeData: null,
    })

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const fileId = buildLiveFileId(now, sequence)
      const { data: created, error: insertError } = await supabase
        .from('matters')
        .insert({
          firm_id: staff.firmId,
          client_id: clientId,
          matter_type: matterType,
          property_address: propertyAddress || null,
          expected_closing_date: closingDate || null,
          status: 'open',
          opened_at: now.toISOString(),
          created_by_user_id: staff.current.profile.id,
          file_id: fileId,
        })
        .select('id, file_id')
        .single()

      if (!insertError && created) {
        const { error: detailsError } = await supabase.from('matter_file_details').insert({
          matter_id: created.id,
          firm_id: staff.firmId,
          transaction_type:
            typeof seed.transaction_type === 'string' ? seed.transaction_type : transactionTypeFromMatterType(matterType),
          buyer_name: typeof seed.buyer_name === 'string' ? seed.buyer_name : null,
          buyer_email: typeof seed.buyer_email === 'string' ? seed.buyer_email : null,
          buyer_phone: typeof seed.buyer_phone === 'string' ? seed.buyer_phone : null,
          seller_name: typeof seed.seller_name === 'string' ? seed.seller_name : null,
          seller_email: typeof seed.seller_email === 'string' ? seed.seller_email : null,
          seller_phone: typeof seed.seller_phone === 'string' ? seed.seller_phone : null,
        })
        if (detailsError) {
          console.error('[dashboard/matters] details insert error', detailsError)
          return NextResponse.json({ error: 'Failed to create matter file' }, { status: 500 })
        }
        await logAuditEvent(staff.firmId, staff.current.authUser.id, 'matter_created', 'matter', created.id, {
          file_id: created.file_id,
        })
        return NextResponse.json({ success: true, matterId: created.id, fileId: created.file_id })
      }

      if (insertError?.code === '23505') {
        sequence += 1
        continue
      }

      console.error('[dashboard/matters] insert error', insertError)
      return NextResponse.json({ error: 'Failed to create matter' }, { status: 500 })
    }

    return NextResponse.json({ error: 'Failed to allocate a file id' }, { status: 500 })
  } catch (e) {
    console.error('[dashboard/matters] create error', e)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
