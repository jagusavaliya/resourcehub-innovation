import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const headers: Record<string, string> = { "Content-Type": "application/json", apikey: serviceRoleKey, Authorization: `Bearer ${serviceRoleKey}` };

    const now = new Date();
    const thirtyDays = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
    const sevenDays = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
    const today = now.toISOString().split("T")[0];

    const subsRes = await fetch(`${supabaseUrl}/rest/v1/subscriptions?status=eq.active&select=*`, { headers });
    const subscriptions = await subsRes.json();

    const notifications: any[] = [];
    const updates: any[] = [];

    for (const sub of subscriptions) {
      const rd = sub.renewal_date;
      let alertTier = "none";
      let shouldNotify = false;

      if (rd <= today) { alertTier = "expired"; shouldNotify = true; updates.push({ id: sub.id, status: "expired", alert_tier: "expired" }); }
      else if (rd <= sevenDays) { alertTier = "7_day"; shouldNotify = sub.alert_tier !== "7_day" && sub.alert_tier !== "expired"; updates.push({ id: sub.id, alert_tier: "7_day" }); }
      else if (rd <= thirtyDays) { alertTier = "30_day"; shouldNotify = sub.alert_tier === "none"; updates.push({ id: sub.id, alert_tier: "30_day" }); }

      if (shouldNotify) {
        const membersRes = await fetch(`${supabaseUrl}/rest/v1/tenant_members?tenant_id=eq.${sub.tenant_id}&role=eq.admin&select=user_id`, { headers });
        const members = await membersRes.json();
        for (const m of members) {
          notifications.push({ tenant_id: sub.tenant_id, user_id: m.user_id, type: "subscription_renewal",
            message: `Subscription "${sub.service_name}" renews on ${rd}. ${alertTier === "expired" ? "PAST DUE!" : alertTier === "7_day" ? "7 days remaining!" : "30 days remaining."}` });
        }
      }
    }

    for (const u of updates) {
      const { id, ...fields } = u;
      await fetch(`${supabaseUrl}/rest/v1/subscriptions?id=eq.${id}`, { method: "PATCH", headers, body: JSON.stringify(fields) });
    }
    if (notifications.length > 0) await fetch(`${supabaseUrl}/rest/v1/notifications`, { method: "POST", headers, body: JSON.stringify(notifications) });

    return new Response(JSON.stringify({ processed: subscriptions.length, updated: updates.length, notified: notifications.length }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
