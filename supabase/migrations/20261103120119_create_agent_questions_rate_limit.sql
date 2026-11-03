/*
# Registro de preguntas al asistente De Qué Va

1. New Tables
- `agent_questions`: una fila por cada pregunta que un miembro hace al asistente.
  - `id` (uuid, clave primaria)
  - `user_id` (uuid, miembro que pregunta; por defecto el usuario con sesión iniciada)
  - `created_at` (fecha y hora de la pregunta)

2. Security
- RLS activado en `agent_questions`.
- Solo usuarios con sesión iniciada pueden insertar y leer sus propias filas.
- La función del agente cuenta las preguntas recientes del miembro para aplicar el límite por minuto.

3. Notes
- Solo se añade una tabla nueva; no se modifica ninguna existente.
*/

CREATE TABLE IF NOT EXISTS public.agent_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS agent_questions_user_created_idx ON public.agent_questions (user_id, created_at);

ALTER TABLE public.agent_questions ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON public.agent_questions TO authenticated;

DROP POLICY IF EXISTS "select_own_agent_questions" ON public.agent_questions;
CREATE POLICY "select_own_agent_questions" ON public.agent_questions FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_agent_questions" ON public.agent_questions;
CREATE POLICY "insert_own_agent_questions" ON public.agent_questions FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
