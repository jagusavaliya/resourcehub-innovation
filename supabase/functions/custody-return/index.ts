import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: corsHeaders });

  try {
    const { custody_id, asset_id, returned_by, tenant_id } = await req.json();
    if (!custody_id || !asset_id || !returned_by || !tenant_id) {
      return new Response(JSON.stringify({ error: "Missing required fields" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const headers: Record<string, string> = { "Content-Type": "application/json", apikey: serviceRoleKey, Authorization: `Bearer ${serviceRoleKey}` };

    const custodyRes = await fetch(`${supabaseUrl}/rest/v1/custody_ledger_entries?id=eq.${custody_id}&status=eq.active&select=*`, { headers });
    const custody = await custodyRes.json();
    if (!custody || custody.length === 0) {
      return new Response(JSON.stringify({ error: "No active custody record found" }), { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    await fetch(`${supabaseUrl}/rest/v1/custody_ledger_entries?id=eq.${custody_id}`, {
      method: "PATCH", headers,
      body: JSON.stringify({ returned_at: new Date().toISOString(), returned_by, status: "returned" }),
    });

    await fetch(`${supabaseUrl}/rest/v1/hardware_assets?id=eq.${asset_id}`, {
      method: "PATCH", headers,
      body: JSON.stringify({ status: "available", lifecycle_phase: "available", current_custody_id: null }),
    });

    await fetch(`${supabaseUrl}/rest/v1/audit_logs`, {
      method: "POST", headers,
      body: JSON.stringify({ tenant_id, user_id: returned_by, action: "custody_return", entity_type: "hardware_asset", entity_id: asset_id, details: { custody_id } }),
    });

    return new Response(JSON.stringify({ success: true }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
