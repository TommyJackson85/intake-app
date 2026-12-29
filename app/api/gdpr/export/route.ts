/**
 * GET /api/gdpr/export
 * GDPR Data Export - Download all firm data as JSON
 *
 * Uses the Supabase session and the signed-in profile firm_id.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSupabase } from '@/lib/serverSupabase';
import { getCurrentUserServer } from '@/lib/server/current-user';
import { logGDPRExport } from '@/lib/auditLog';
import {
  unauthorizedResponse,
  serverErrorResponse,
  jsonResponse,
  badRequestResponse,
} from '@/lib/apiResponse';
import { GDPRExportData } from '@/types/database';

export async function GET(_request: NextRequest) {
  try {
    const current = await getCurrentUserServer();
    if (!current) {
      return unauthorizedResponse();
    }
    if (!current.profile.firm_id) {
      return badRequestResponse('Firm required');
    }
    if ((current.profile.role ?? 'lawyer') === 'client') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const firmId = current.profile.firm_id;
    const userId = current.profile.id;

    const supabase = await getServerSupabase();
    const [
      clientsRes,
      mattersRes,
      amlChecksRes,
      auditEventsRes,
      leadsRes,
    ] = await Promise.all([
      supabase.from('clients').select('*').eq('firm_id', firmId),
      supabase.from('matters').select('*').eq('firm_id', firmId),
      supabase.from('aml_checks').select('*').eq('firm_id', firmId),
      supabase.from('audit_logs').select('*').eq('firm_id', firmId),
      supabase.from('marketing_leads').select('*').eq('firm_id', firmId),
    ]);

    if (
      clientsRes.error ||
      mattersRes.error ||
      amlChecksRes.error ||
      auditEventsRes.error ||
      leadsRes.error
    ) {
      const error =
        clientsRes.error ||
        mattersRes.error ||
        amlChecksRes.error ||
        auditEventsRes.error ||
        leadsRes.error;
      console.error('[GDPR Export] Query error:', error);
      return serverErrorResponse(error);
    }

    // Live table rows do not match the handwritten GDPR export types.
    const exportData = {
      exported_at: new Date().toISOString(),
      firm_id: firmId,
      clients: clientsRes.data || [],
      matters: mattersRes.data || [],
      aml_checks: amlChecksRes.data || [],
      audit_events: auditEventsRes.data || [],
      marketing_leads: leadsRes.data || [],
    } as unknown as GDPRExportData;

    await logGDPRExport(firmId, userId, 'json');

    return jsonResponse(exportData);
  } catch (err: any) {
    console.error('[GDPR Export] Exception:', err);
    return serverErrorResponse(err);
  }
}
