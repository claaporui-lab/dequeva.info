const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const NASA_DEMO_KEY = "DEMO_KEY";
const RETRY_DELAY_MS = 2000;
const LOOKBACK_DAYS = 7;
const EDITORIAL_NOTE = /(?<=^|[.!?]\s+)(?:Imagen de mañana|Tomorrow's picture):/gi;

type Apod = { title: string; date: string; explanation: string; url: string; hdurl: string; copyright: string };

const text = (value: unknown, max = 300) => (typeof value === "string" ? value.trim().slice(0, max) : "");

function isUsableEntry(data: Record<string, unknown>): boolean {
  return data.media_type === "image"
    && !text(data.url, 1000).includes("nasa-logo")
    && text(data.title, 300) !== "NASA Science";
}

function cleanExplanation(raw: string): string {
  const notes = [...raw.matchAll(EDITORIAL_NOTE)];
  const lastNote = notes.at(-1);
  return (lastNote ? raw.slice(0, lastNote.index) : raw).trim();
}

function toApod(data: Record<string, unknown>): Apod {
  return {
    title: text(data.title, 300),
    date: text(data.date, 20),
    explanation: cleanExplanation(text(data.explanation, 10000)),
    url: text(data.url, 500),
    hdurl: text(data.hdurl, 500),
    copyright: text(data.copyright, 120),
  };
}

function daysAgoUtc(days: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
}

async function requestApod(date: string | null, key: string): Promise<Response> {
  const params = new URLSearchParams({ api_key: key });
  if (date) params.set("date", date);
  return fetch(`https://api.nasa.gov/planetary/apod?${params}`, { signal: AbortSignal.timeout(10000) });
}

async function apod(): Promise<Apod> {
  let key = Deno.env.get("NASA_API_KEY") || NASA_DEMO_KEY;

  const lookup = async (date: string | null): Promise<Apod | null> => {
    let response = await requestApod(date, key);
    if (response.status === 403 && key !== NASA_DEMO_KEY) {
      console.error("explora nasa: NASA_API_KEY rechazada, se usa DEMO_KEY");
      key = NASA_DEMO_KEY;
      response = await requestApod(date, key);
    }
    if (!response.ok) {
      console.error("explora nasa", date ?? "hoy", response.status);
      return null;
    }
    const data = (await response.json().catch(() => null)) as Record<string, unknown> | null;
    if (!data || !isUsableEntry(data)) return null;
    return toApod(data);
  };

  let entry = await lookup(null);
  if (!entry) {
    await new Promise(resolve => setTimeout(resolve, RETRY_DELAY_MS));
    entry = await lookup(null);
  }
  for (let days = 1; !entry && days <= LOOKBACK_DAYS; days++) {
    entry = await lookup(daysAgoUtc(days));
  }
  if (!entry) throw new Error(`Sin foto válida en los últimos ${LOOKBACK_DAYS} días`);
  return entry;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);
    return json(await apod());
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    console.error("explora error", detail);
    return json({ error: "Ahora mismo no podemos cargar esto", detail }, 502);
  }
});
