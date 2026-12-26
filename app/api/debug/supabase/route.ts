// app/api/debug/supabase/route.ts
export async function GET() {
  if (process.env.NODE_ENV !== 'development') {
    return new Response('Not found', { status: 404 })
  }

  return new Response(
    JSON.stringify(
      {
        envUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
      },
      null,
      2
    ),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );
}
