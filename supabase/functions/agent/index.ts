import { createClient } from "npm:@supabase/supabase-js@2";
import { ChatOpenAI } from "npm:@langchain/openai@0.6.3";
import { HumanMessage, SystemMessage } from "npm:@langchain/core@0.3.66/messages";
import { DynamicStructuredTool } from "npm:@langchain/core@0.3.66/tools";
import { createReactAgent } from "npm:@langchain/langgraph@0.2.74/prebuilt";
import { z } from "npm:zod@3.23.8";
import { SYSTEM_PROMPT } from "./prompt.ts";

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

const MAX_MESSAGE_LENGTH = 2000;

function buildSearchTool(tavilyKey: string) {
  return new DynamicStructuredTool({
    name: "buscar_en_internet",
    description: "Busca información actual en internet con Tavily. Devuelve títulos, enlaces y extractos.",
    schema: z.object({ query: z.string().min(2).max(300).describe("Consulta de búsqueda") }),
    func: async ({ query }) => {
      const response = await fetch("https://api.tavily.com/search", {
        method: "POST",
        headers: { Authorization: `Bearer ${tavilyKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ query, max_results: 5, search_depth: "basic" }),
      });
      if (!response.ok) throw new Error(`Tavily respondió ${response.status}`);
      const data = await response.json();
      const results = Array.isArray(data?.results) ? data.results : [];
      return JSON.stringify(
        results.map((r: { title?: string; url?: string; content?: string }) => ({
          title: r.title ?? "",
          url: r.url ?? "",
          content: r.content ?? "",
        })),
      );
    },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);

    const authHeader = req.headers.get("Authorization") ?? "";
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) return json({ error: "Necesitas iniciar sesión" }, 401);

    const body = await req.json().catch(() => null);
    const message = typeof body?.message === "string" ? body.message.trim() : "";
    if (!message || message.length > MAX_MESSAGE_LENGTH) {
      return json({ error: `El mensaje debe tener entre 1 y ${MAX_MESSAGE_LENGTH} caracteres` }, 400);
    }

    const openRouterKey = Deno.env.get("OPENROUTER_API_KEY");
    const tavilyKey = Deno.env.get("TAVILY_API_KEY");
    if (!openRouterKey || !tavilyKey) {
      return json({ error: "El agente no está configurado todavía" }, 503);
    }

    const llm = new ChatOpenAI({
      model: "openrouter/free",
      apiKey: openRouterKey,
      temperature: 0.3,
      configuration: { baseURL: "https://openrouter.ai/api/v1" },
    });

    const agent = createReactAgent({ llm, tools: [buildSearchTool(tavilyKey)] });
    const result = await agent.invoke({
      messages: [new SystemMessage(SYSTEM_PROMPT), new HumanMessage(message)],
    });

    const last = result.messages.at(-1);
    const reply = typeof last?.content === "string" ? last.content : "";
    if (!reply) return json({ error: "El agente no ha devuelto respuesta" }, 502);

    return json({ reply });
  } catch (err) {
    console.error("agent error", err);
    return json({ error: "No se ha podido completar la consulta. Inténtalo de nuevo." }, 500);
  }
});
