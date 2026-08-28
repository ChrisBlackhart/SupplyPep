import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getPaymentProvider } from '@/lib/payments';
import { getShippingProvider } from '@/lib/shipping';
import { getTaxProvider } from '@/lib/tax';
import { getEmailProvider } from '@/lib/email';

export const dynamic = 'force-dynamic';

/** Health endpoint for the external uptime probe (docs/DEPLOYMENT.md §6). */
export async function GET() {
  let db = 'unconfigured';
  try {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { error } = await supabase.from('app_events').select('id').limit(1);
      db = error ? `error:${error.code ?? 'unknown'}` : 'ok';
    }
  } catch {
    db = 'error:exception';
  }

  const body = {
    ok: db === 'ok' || db === 'unconfigured',
    db,
    providers: {
      payment: getPaymentProvider().name,
      shipping: getShippingProvider().name,
      tax: getTaxProvider().name,
      email: getEmailProvider().name,
    },
    time: new Date().toISOString(),
  };

  return NextResponse.json(body, { status: body.ok ? 200 : 503 });
}
