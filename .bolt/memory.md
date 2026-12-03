# Project memory

## Product intent & audience

- Spanish-language community platform branded around mascot "Dequevito" (also serves as AI assistant).
- Audience: members of the Dequevito community — forum, live chat, podcast, news, and membership cards ("carné").

## Brand personality & voice

- Playful, community-driven, approachable; mascot-led identity ("Dequevito").
- UI copy in Spanish.

## Visual design & UX direction

- Vite + React + Tailwind CSS + Lucide React icons; `@/` path alias to `src/`.
- Single-page layout with top nav; sections: Inicio · Qué es · Comunidad · Pregúntale a Dequevito · Noticias · Explora · Podcast · Suscripción · Equipo.
- "Pregúntale a Dequevito" is the only highlighted nav entry.
- Comunidad: wide header + two large cards (forum, live chat) side by side.
- One Dequevito mascot image max per section; "Qué es" has none.
- Carné (member card): cream notebook-grid background #FFF8E1 built as an absolute inset-0 layer (z-0) inside a relative/overflow-hidden rounded container, with two 1px linear-gradients in soft orange, background-size 32px 32px; content on top at relative z-10. Must fully cover the card on desktop and mobile.
- Dequevito section: single large card with very rounded corners, lavender #F0EBF5 gradient to soft pink #FDE7EF, thin pink border, decorative stars/circles in pink/light orange; inside: left = mascot + explanation + three ideas ("Te acompaña, Te explica, Te responde"); right = AI chat; stacked on mobile; dark readable text. No blue background.
- Suscripción: emphasized main card — 3px pink border, stronger shadow, orange "Gratis en el lanzamiento" badge, larger title, larger pink "Hazte miembro" button; 3-step strip under title ("1. Regístrate gratis · 2. Consigue tu carné · 3. Participa sin límites"); existing 4,99 €/mes price box kept.
- Aesthetic: beautiful, production-grade, non-cookie-cutter.

## Decisions, constraints & rationale

- Merged "Conoce a Dequevito" + AI chat into one "Pregúntale a Dequevito" section to reduce nav clutter.
- Member card functionality and "Editar mi carné" must remain untouched; don't alter existing Dequevito/section images.
- Free uses and subscription behavior must never be modified without request.
- User prefers minimal, scoped changes and short answers (no long reports).
- Carné background was fixed by moving the grid to a dedicated full-height layer (previous approach only covered content height).
- No extra UI/icon packages beyond built-in stack.

## Open questions & assumptions

- Assumed single-page app with scroll-to-section nav (not multi-route).
- "Noticias" content source/format not specified.
- Live chat (community) and AI chat (Dequevito) are separate features.