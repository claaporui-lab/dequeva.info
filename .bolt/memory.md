# Project memory

## Product intent & audience

- Spanish-language community platform branded around mascot "Dequevito" (also serves as AI assistant).
- Audience: members of the Dequevito community — includes forum participation, live chat, podcast, news, and membership cards.

## Brand personality & voice

- Playful, community-driven, approachable; mascot-led identity ("Dequevito").
- UI copy in Spanish.

## Visual design & UX direction

- Vite + React + Tailwind CSS + Lucide React icons; `@/` path alias to `src/`.
- Single-page layout with top nav bar; sections ordered: Inicio · Qué es · Comunidad · Pregúntale a Dequevito · Noticias · Explora · Podcast · Suscripción · Equipo.
- "Pregúntale a Dequevito" is the only highlighted nav entry; scrolls to merged mascot + AI-chat section.
- Comunidad: wide header + two large cards (forum, live chat) side by side.
- Suscripción: large central member-card ("carné") with benefits beside it.
- One Dequevito mascot image max per section; "Qué es" has none.
- Aesthetic: beautiful, production-grade, non-cookie-cutter.

## Decisions, constraints & rationale

- Merged "Conoce a Dequevito" and AI chat into one "Pregúntale a Dequevito" section to reduce nav clutter and unify mascot + assistant.
- Removed duplicate Dequevito from "Qué es" to avoid mascot overuse.
- Member card functionality and "Editar mi carné" must remain untouched.
- Do not alter existing Dequevito images or other section images.
- No extra UI/icon packages beyond built-in stack.

## Open questions & assumptions

- Assumed single-page app with scroll-to-section nav (not multi-route).
- "Noticias" section was added per request; content source/format for news not specified.
- Live chat and AI chat are separate features (community live chat vs. Dequevito AI assistant) — assumed distinct implementations.