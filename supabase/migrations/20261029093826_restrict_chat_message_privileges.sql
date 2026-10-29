REVOKE ALL ON public.chat_messages FROM anon;
REVOKE ALL ON public.chat_messages FROM authenticated;
GRANT SELECT, DELETE ON public.chat_messages TO authenticated;
GRANT INSERT (body) ON public.chat_messages TO authenticated;
