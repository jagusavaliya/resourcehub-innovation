import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: corsHeaders });

  try {
    const { asset_id, assigned_to, expected_return_date, tenant_id, assigned_by } = await req.json();
    if (!asset_id || !assigned_to || !tenant_id || !assigned_by) {
      return new Response(JSON.stringify({ error: "Missing required fields" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const headers: Record<string, string> = { "Content-Type": "application/json", apikey: serviceRoleKey, Authorization: `Bearer ${serviceRoleKey}` };

    // Check duplicate active custody
    const custodyCheck = await fetch(`${supabaseUrl}/rest/v1/custody_ledger_entries?asset_id=eq.${asset_id}&status=eq.active&select=id`, { headers });
    const existingCustody = await custodyCheck.json();
    if (existingCustody.length > 0) {
      return new Response(JSON.stringify({ error: "Asset already has an active custody record" }), { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Generate signature
    const sigData = `${asset_id}-${assigned_to}-${assigned_by}-${Date.now()}`;
    const sigBuffer = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(sigData));
    const signatureHash = Array.from(new Uint8Array(sigBuffer)).map(b => b.toString(16).padStart(2, "0")).join("");

    // Create custody entry
    const custodyRes = await fetch(`${supabaseUrl}/rest/v1/custody_ledger_entries`, {
      method: "POST", headers,
      body: JSON.stringify({ tenant_id, asset_id, assigned_to, assigned_by, expected_return_date: expected_return_date || null, signature_hash: signatureHash, status: "active" }),
    });
    const custody = await custodyRes.json();
    if (!custodyRes.ok) return new Response(JSON.stringify({ error: "Failed to create custody", details: custody }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    // Update asset
    await fetch(`${supabaseUrl}/rest/v1/hardware_assets?id=eq.${asset_id}`, {
      method: "PATCH", headers,
      body: JSON.stringify({ status: "assigned", lifecycle_phase: "held", current_custody_id: custody[0].id }),
    });

    // Notify
    await fetch(`${supabaseUrl}/rest/v1/notifications`, {
      method: "POST", headers,
      body: JSON.stringify({ tenant_id, user_id: assigned_to, type: "asset_assigned", message: `An asset has been assigned to you. Return by ${expected_return_date || "N/A"}.` }),
    });

    // Audit
    await fetch(`${supabaseUrl}/rest/v1/audit_logs`, {
      method: "POST", headers,
      body: JSON.stringify({ tenant_id, user_id: assigned_by, action: "custody_checkout", entity_type: "hardware_asset", entity_id: asset_id, details: { assigned_to, custody_id: custody[0].id } }),
    });

    return new Response(JSON.stringify({ success: true, custody: custody[0] }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
