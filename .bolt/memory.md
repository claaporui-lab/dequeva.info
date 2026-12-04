# Project memory

## Product intent & audience

- Spanish-language community platform branded around mascot "Dequevito" (also serves as AI assistant).
- Audience: members of the Dequevito community — forum, live chat, podcast, news, membership cards ("carné"), streaks/racha mechanics, and a "familia Dequevito" of characters.

## Brand personality & voice

- Playful, community-driven, approachable; mascot-led identity ("Dequevito").
- UI copy in Spanish.
- Character family: "Dequevita" (with a flame) exists alongside Dequevito; she appears unlocking the streak (racha) and is the first member of the familia Dequevito.

## Visual design & UX direction

- Vite + React + Tailwind CSS + Lucide React icons; `@/` path alias to `src/`.
- Single-page layout with top nav; sections: Inicio · Qué es · Comunidad · Pregúntale a Dequevito · Noticias · Explora · Podcast · Suscripción · Equipo.
- "Pregúntale a Dequevito" is the only highlighted nav entry.
- Comunidad: wide header + two large cards (forum, live chat) side by side.
- One Dequevito mascot image max per section; "Qué es" has none.
- Carné (member card): cream notebook-grid background #FFF8E1 as absolute inset-0 layer (z-0) inside a relative/overflow-hidden rounded container, two 1px linear-gradients in soft orange, background-size 32px 32px; content at relative z-10. Must fully cover the card on desktop and mobile.
- Dequevito section: single large card, very rounded corners, lavender #F0EBF5 → soft pink #FDE7EF gradient, thin pink border, decorative stars/circles in pink/light orange; left = mascot + brief presentation, right = AI chat; stacked on mobile; dark readable text; no blue background. Idea cards ("Te acompaña, Te explica, Te responde") removed.
- Suscripción: large bold solid pink #EB6593 card — very rounded corners, strong shadow, generous padding. Large white text "Suscripción por 4,99 €/mes"; beside it (below on mobile) a light-orange #FDB95C label with dark text: "Por ahora, gratis por el lanzamiento". Inside the same card: big white "Hazte miembro" button with pink text + benefits. Old small price box removed as duplicate.
- Aesthetic: beautiful, production-grade, non-cookie-cutter.

## Decisions, constraints & rationale

- Merged "Conoce a Dequevito" + AI chat into one "Pregúntale a Dequevito" section to reduce nav clutter.
- Member card functionality and "Editar mi carné" must remain untouched; don't alter existing Dequevito/section images.
- Free uses and subscription behavior must never be modified without request; no payments logic added.
- User prefers minimal, scoped changes and very short answers (no reports).
- Main sections live in `src/App.tsx`; character/streak data (familia, unlock window) uses the attached Dequevita image.
- Carné background was fixed by moving the grid to a dedicated full-height layer (previous approach only covered content height).
- No extra UI/icon packages beyond built-in stack.
- An import error related to the Dequevita image was fixed; the app compiles correctly.

## Open questions & assumptions

- Assumed single-page app with scroll-to-section nav (not multi-route).
- "Noticias" content source/format not specified.
- Live chat (community) and AI chat (Dequevito) are separate features.
- Full roster/purpose of the "familia Dequevito" characters beyond Dequevita not yet specified.