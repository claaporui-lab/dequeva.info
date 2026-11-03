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

class UpstreamError extends Error {
  constructor(public status: number) {
    super(`Upstream ${status}`);
  }
}

async function fetchJson(url: string): Promise<unknown> {
  const response = await fetch(url, { headers: { Accept: "application/json" } });
  if (!response.ok) throw new UpstreamError(response.status);
  return response.json();
}

const text = (value: unknown, max = 300) => (typeof value === "string" ? value.trim().slice(0, max) : "");

async function translateToSpanish(texts: string[]): Promise<string[] | null> {
  if (texts.length === 0) return [];
  const key = Deno.env.get("OPENROUTER_API_KEY");
  if (!key) return null;
  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "openrouter/free",
        messages: [
          {
            role: "system",
            content: "Traduce al español los textos que recibes. Responde solo con un array JSON de strings, con el mismo número de elementos y el mismo orden. Conserva nombres propios, cifras y fechas. Si un texto está vacío, devuelve una cadena vacía.",
          },
          { role: "user", content: JSON.stringify(texts) },
        ],
      }),
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) return null;
    const payload = (await response.json()) as { choices?: { message?: { content?: string } }[] };
    const content = payload.choices?.[0]?.message?.content ?? "";
    const parsed: unknown = JSON.parse(content.slice(content.indexOf("["), content.lastIndexOf("]") + 1));
    if (!Array.isArray(parsed) || parsed.length !== texts.length || !parsed.every(t => typeof t === "string")) return null;
    return (parsed as string[]).map(t => t.trim());
  } catch (err) {
    console.error("explora translation", err);
    return null;
  }
}

async function apod() {
  const key = Deno.env.get("NASA_API_KEY") || "DEMO_KEY";
  const data = (await fetchJson(`https://api.nasa.gov/planetary/apod?api_key=${encodeURIComponent(key)}`)) as Record<string, unknown>;
  const title = text(data.title);
  const explanation = text(data.explanation, 2000);
  const spanish = await translateToSpanish([title, explanation]);
  return {
    title: spanish?.[0] || title,
    date: text(data.date, 20),
    explanation: spanish?.[1] || explanation,
    translated: spanish !== null,
    mediaType: data.media_type === "video" ? "video" : "image",
    url: text(data.url, 500),
    hdurl: text(data.hdurl, 500),
    copyright: text(data.copyright, 120),
  };
}

async function quakes() {
  const data = (await fetchJson("https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.geojson")) as {
    features?: { id: string; properties: { mag: number | null; place: string | null; time: number; url: string } }[];
  };
  const features = Array.isArray(data.features) ? data.features : [];
  const quakes = features
    .map(f => ({
      id: f.id,
      magnitude: typeof f.properties.mag === "number" ? f.properties.mag : 0,
      place: text(f.properties.place, 200),
      time: f.properties.time,
      url: text(f.properties.url, 500),
    }))
    .sort((a, b) => b.time - a.time)
    .slice(0, 10);
  const places = await translateToSpanish(quakes.map(q => q.place));
  return quakes.map((q, i) => ({ ...q, place: places?.[i] || q.place }));
}

const SPORTS_BASE = "https://www.thesportsdb.com/api/v1/json/3/";

async function sportsSearch(team: string) {
  const data = (await fetchJson(`${SPORTS_BASE}searchteams.php?t=${encodeURIComponent(team)}`)) as {
    teams?: Record<string, string | null>[] | null;
  };
  return (data.teams ?? []).slice(0, 6).map(t => ({
    id: text(t.idTeam, 20),
    name: text(t.strTeam, 120),
    badge: text(t.strTeamBadge, 500),
    league: text(t.strLeague, 120),
    stadium: text(t.strStadium, 120),
    country: text(t.strCountry, 80),
  }));
}

type SportsEvent = Record<string, string | null>;

function mapEvent(e: SportsEvent) {
  return {
    id: text(e.idEvent, 20),
    title: text(e.strEvent, 200),
    date: text(e.dateEvent, 20),
    home: text(e.strHomeTeam, 120),
    away: text(e.strAwayTeam, 120),
    homeScore: e.intHomeScore ?? null,
    awayScore: e.intAwayScore ?? null,
  };
}

async function sportsEvents(teamId: string) {
  const [last, next] = await Promise.all([
    fetchJson(`${SPORTS_BASE}eventslast.php?id=${encodeURIComponent(teamId)}`) as Promise<{ results?: SportsEvent[] | null }>,
    fetchJson(`${SPORTS_BASE}eventsnext.php?id=${encodeURIComponent(teamId)}`) as Promise<{ events?: SportsEvent[] | null }>,
  ]);
  return {
    last: (last.results ?? []).slice(0, 5).map(mapEvent),
    next: (next.events ?? []).slice(0, 5).map(mapEvent),
  };
}

async function books(query: string) {
  const data = (await fetchJson(
    `https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&limit=8&fields=key,title,author_name,first_publish_year,cover_i`,
  )) as { docs?: Record<string, unknown>[] };
  return (data.docs ?? []).slice(0, 8).map(d => ({
    key: text(d.key, 100),
    title: text(d.title, 200),
    author: Array.isArray(d.author_name) ? text(d.author_name[0], 120) : "",
    year: typeof d.first_publish_year === "number" ? d.first_publish_year : null,
    coverId: typeof d.cover_i === "number" ? d.cover_i : null,
  }));
}

async function country(name: string) {
  const data = await fetchJson(
    `https://countries.dev/name/${encodeURIComponent(name)}?fields=name,capital,flag,flags,languages,currencies,callingCodes`,
  );
  if (!Array.isArray(data) || data.length === 0) return null;
  const c = data[0] as Record<string, unknown>;
  const flags = (c.flags ?? {}) as Record<string, unknown>;
  const languages = Array.isArray(c.languages) ? c.languages as Record<string, unknown>[] : [];
  const currencies = Array.isArray(c.currencies) ? c.currencies as Record<string, unknown>[] : [];
  const callingCodes = Array.isArray(c.callingCodes) ? c.callingCodes as unknown[] : [];
  const base = {
    name: text(c.name, 120),
    capital: text(c.capital, 120),
    flag: text(c.flag, 10),
    flagUrl: text(flags.png, 500),
    languages: languages.map(l => text(l.name, 60)).filter(Boolean),
    currencies: currencies.map(cur => text(cur.name, 60)).filter(Boolean),
    callingCode: callingCodes.length ? `+${text(callingCodes[0], 10)}` : "",
  };
  const translated = await translateToSpanish([base.name, ...base.languages, ...base.currencies]);
  if (!translated) return base;
  const [name, ...rest] = translated;
  return {
    ...base,
    name: name || base.name,
    languages: rest.slice(0, base.languages.length).map((t, i) => t || base.languages[i]),
    currencies: rest.slice(base.languages.length).map((t, i) => t || base.currencies[i]),
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    const action = text(body?.action, 30);
    const query = text(body?.query, 120);

    if (action === "apod") return json(await apod());
    if (action === "quakes") return json({ quakes: await quakes() });
    if (action === "sports_search") {
      if (query.length < 2) return json({ error: "Escribe al menos 2 letras" }, 400);
      return json({ teams: await sportsSearch(query) });
    }
    if (action === "sports_events") {
      const teamId = text(body?.teamId, 20);
      if (!/^\d+$/.test(teamId)) return json({ error: "Equipo no válido" }, 400);
      return json(await sportsEvents(teamId));
    }
    if (action === "books") {
      if (query.length < 2) return json({ error: "Escribe al menos 2 letras" }, 400);
      return json({ books: await books(query) });
    }
    if (action === "country") {
      if (query.length < 2) return json({ error: "Escribe al menos 2 letras" }, 400);
      const result = await country(query);
      if (!result) return json({ error: "No hemos encontrado ese país" }, 404);
      return json(result);
    }
    return json({ error: "Acción no válida" }, 400);
  } catch (err) {
    if (err instanceof UpstreamError && err.status === 429) {
      return json({ error: "Hay demasiadas peticiones ahora mismo. Inténtalo en unos minutos." }, 429);
    }
    console.error("explora error", err);
    return json({ error: "Ahora mismo no podemos cargar esto" }, 502);
  }
});
