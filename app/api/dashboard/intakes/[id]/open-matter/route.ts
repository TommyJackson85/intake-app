import { NextResponse } from 'next/server'
import { getServerSupabase } from '@/lib/serverSupabase'
import { requireStaffUser } from '@/lib/server/requireStaff'
import { logAuditEvent } from '@/lib/auditLog'
import {
  asIntakeDataRecord,
  buildLiveFileId,
  clientNameFromLead,
  escapeIlikeExact,
  expectedClosingDateFromIntake,
  nextLiveFileSequence,
  openMatterBlockReason,
  type LiveIntakeLeadGate,
} from '@/lib/liveIntakeMatter'
import { matterFileSeedFromIntake } from '@/lib/liveMatterFile'

const LEAD_SELECT =
  'id, firm_id, status, submitted_at, conflict_check_status, linked_client_id, linked_matter_id, archived_at, client_email, client_full_name, client_phone, matter_type, property_address, intake_data'

function isUniqueViolation(error: { code?: string } | null): boolean {
  return error?.code === '23505'
}

export async function POST(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const staff = await requireStaffUser()
    if ('error' in staff) return staff.error

    const { id } = await ctx.params
    if (!id) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const supabase = await getServerSupabase()
    const { data: lead, error } = await supabase
      .from('leads')
      .select(LEAD_SELECT)
      .eq('id', id)
      .eq('firm_id', staff.firmId)
      .maybeSingle()

    if (error) {
      console.error('[open-matter] load error', error)
      return NextResponse.json({ error: 'Failed to load intake' }, { status: 500 })
    }
    if (!lead) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    if (lead.linked_matter_id) {
      return NextResponse.json({
        success: true,
        alreadyOpened: true,
        matterId: lead.linked_matter_id,
        clientId: lead.linked_client_id,
      })
    }

    const gate: LiveIntakeLeadGate = {
      status: lead.status,
      submitted_at: lead.submitted_at,
      conflict_check_status: lead.conflict_check_status,
      linked_matter_id: lead.linked_matter_id,
      archived_at: lead.archived_at,
      client_email: lead.client_email,
      client_full_name: lead.client_full_name,
      matter_type: lead.matter_type,
      property_address: lead.property_address,
      intake_data: asIntakeDataRecord(lead.intake_data),
    }
    const blocked = openMatterBlockReason(gate)
    if (blocked) return NextResponse.json({ error: blocked }, { status: 409 })

    const email = lead.client_email.trim()
    const { data: existingClients, error: clientLookupError } = await supabase
      .from('clients')
      .select('id, email')
      .eq('firm_id', staff.firmId)
      .ilike('email', escapeIlikeExact(email))
      .limit(1)

    if (clientLookupError) {
      console.error('[open-matter] client lookup error', clientLookupError)
      return NextResponse.json({ error: 'Failed to look up client' }, { status: 500 })
    }

    let clientId = existingClients?.[0]?.id ?? null
    if (!clientId) {
      const { data: createdClient, error: clientInsertError } = await supabase
        .from('clients')
        .insert({
          firm_id: staff.firmId,
          full_name: clientNameFromLead(gate),
          email,
          phone: lead.client_phone,
          created_by_user_id: staff.current.profile.id,
        })
        .select('id')
        .single()

      if (clientInsertError || !createdClient) {
        console.error('[open-matter] client insert error', clientInsertError)
        return NextResponse.json({ error: 'Failed to create client' }, { status: 500 })
      }
      clientId = createdClient.id
    }

    const { data: existingMatter } = await supabase
      .from('matters')
      .select('id, client_id, file_id')
      .eq('firm_id', staff.firmId)
      .eq('source_lead_id', id)
      .maybeSingle()

    let matterId = existingMatter?.id ?? null
    let fileId = existingMatter?.file_id ?? null

    if (!matterId) {
      const now = new Date()
      const { data: fileRows, error: fileError } = await supabase
        .from('matters')
        .select('file_id')
        .eq('firm_id', staff.firmId)
        .like('file_id', `LI-${now.getUTCFullYear()}-%`)

      if (fileError) {
        console.error('[open-matter] file id lookup error', fileError)
        return NextResponse.json({ error: 'Failed to allocate a file id' }, { status: 500 })
      }

      let sequence = nextLiveFileSequence(
        (fileRows || []).map((row) => row.file_id),
        now
      )

      for (let attempt = 0; attempt < 5 && !matterId; attempt += 1) {
        fileId = buildLiveFileId(now, sequence)
        const seed = matterFileSeedFromIntake({
          matterType: lead.matter_type,
          clientName: lead.client_full_name,
          clientEmail: lead.client_email,
          clientPhone: lead.client_phone,
          intakeData: gate.intake_data,
        })
        const { data: createdMatter, error: matterError } = await supabase
          .from('matters')
          .insert({
            firm_id: staff.firmId,
            client_id: clientId,
            matter_type: lead.matter_type,
            property_address: lead.property_address,
            expected_closing_date: expectedClosingDateFromIntake(gate.intake_data),
            status: 'open',
            opened_at: now.toISOString(),
            created_by_user_id: staff.current.profile.id,
            file_id: fileId,
            source_lead_id: id,
          })
          .select('id, file_id')
          .single()

        if (!matterError && createdMatter) {
          const { error: detailsError } = await supabase.from('matter_file_details').insert({
            matter_id: createdMatter.id,
            firm_id: staff.firmId,
            transaction_type: typeof seed.transaction_type === 'string' ? seed.transaction_type : null,
            special_notes: typeof seed.special_notes === 'string' ? seed.special_notes : null,
            buyer_name: typeof seed.buyer_name === 'string' ? seed.buyer_name : null,
            buyer_email: typeof seed.buyer_email === 'string' ? seed.buyer_email : null,
            buyer_phone: typeof seed.buyer_phone === 'string' ? seed.buyer_phone : null,
            seller_name: typeof seed.seller_name === 'string' ? seed.seller_name : null,
            seller_email: typeof seed.seller_email === 'string' ? seed.seller_email : null,
            seller_phone: typeof seed.seller_phone === 'string' ? seed.seller_phone : null,
          })
          if (detailsError) {
            console.error('[open-matter] details insert error', detailsError)
            return NextResponse.json({ error: 'Failed to open matter file' }, { status: 500 })
          }
          matterId = createdMatter.id
          fileId = createdMatter.file_id
          break
        }

        if (isUniqueViolation(matterError)) {
          const { data: racedMatter } = await supabase
            .from('matters')
            .select('id, file_id')
            .eq('firm_id', staff.firmId)
            .eq('source_lead_id', id)
            .maybeSingle()
          if (racedMatter) {
            matterId = racedMatter.id
            fileId = racedMatter.file_id
            break
          }
          sequence += 1
          continue
        }

        console.error('[open-matter] matter insert error', matterError)
        return NextResponse.json({ error: 'Failed to open matter' }, { status: 500 })
      }
    }

    if (!matterId) {
      return NextResponse.json({ error: 'Failed to allocate a file id' }, { status: 500 })
    }

    const { data: linked, error: linkError } = await supabase
      .from('leads')
      .update({
        linked_client_id: clientId,
        linked_matter_id: matterId,
        status: 'converted',
      })
      .eq('id', id)
      .eq('firm_id', staff.firmId)
      .is('linked_matter_id', null)
      .select('id, linked_client_id, linked_matter_id, status')
      .maybeSingle()

    if (linkError) {
      console.error('[open-matter] lead link error', linkError)
      return NextResponse.json({ error: 'Matter opened, but the intake could not be linked' }, { status: 500 })
    }

    if (!linked) {
      const { data: currentLead } = await supabase
        .from('leads')
        .select('linked_matter_id, linked_client_id')
        .eq('id', id)
        .eq('firm_id', staff.firmId)
        .maybeSingle()
      return NextResponse.json({
        success: true,
        alreadyOpened: true,
        matterId: currentLead?.linked_matter_id ?? matterId,
        clientId: currentLead?.linked_client_id ?? clientId,
        fileId,
      })
    }

    await logAuditEvent(staff.firmId, staff.current.authUser.id, 'intake_matter_opened', 'matter', matterId, {
      lead_id: id,
      client_id: clientId,
      file_id: fileId,
    })

    return NextResponse.json({
      success: true,
      matterId,
      clientId,
      fileId,
    })
  } catch (e) {
    console.error('[open-matter] error', e)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
