import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const FREE_USES_ENABLED = true;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: corsHeaders });
  try {
    if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);
    const body = await req.json().catch(() => null);
    const path = typeof body?.path === "string" ? body.path.trim() : "";
    const visitorKey = typeof body?.visitorKey === "string" ? body.visitorKey.trim() : "";
    if (!/^episode-[a-zA-Z0-9_-]+\.[a-zA-Z0-9]+$/.test(path)) return json({ error: "Audio no válido" }, 400);

    const url = Deno.env.get("SUPABASE_URL")!;
    const anon = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } } });
    const service = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: userData } = await anon.auth.getUser();
    if (!userData.user) {
      if (visitorKey.length < 16 || visitorKey.length > 200) return json({ error: "Necesitas iniciar sesión" }, 401);
      if (FREE_USES_ENABLED) {
        const { data: allowed, error: claimError } = await service.rpc("claim_guest_feature_use", { p_visitor_key: visitorKey, p_feature: "podcast" });
        if (claimError) throw claimError;
        if (allowed !== true) return json({ error: "FREE_LIMIT" }, 403);
      }
    }

    const { data: episode, error: episodeError } = await service.from("episodes").select("id").eq("kind", "premium").eq("audio_path", path).maybeSingle();
    if (episodeError || !episode) return json({ error: "Audio no disponible" }, 404);
    const { data: signed, error: signedError } = await service.storage.from("episode-audio").createSignedUrl(path, 3600);
    if (signedError || !signed?.signedUrl) return json({ error: "Audio no disponible" }, 404);
    return json({ url: signed.signedUrl });
  } catch (error) {
    console.error("premium audio error", error);
    return json({ error: "No se ha podido cargar el audio" }, 500);
  }
});
