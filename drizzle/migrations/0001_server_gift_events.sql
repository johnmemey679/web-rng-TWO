ALTER TABLE public.server_state ADD COLUMN gift_events jsonb NOT NULL DEFAULT '[]'::jsonb;
CREATE OR REPLACE FUNCTION public.append_server_gift(event jsonb) RETURNS void LANGUAGE sql SECURITY INVOKER SET search_path = public AS $$
UPDATE public.server_state SET gift_events = (SELECT coalesce(jsonb_agg(value ORDER BY ord), '[]'::jsonb) FROM jsonb_array_elements(gift_events || jsonb_build_array(event)) WITH ORDINALITY AS e(value, ord) WHERE ord > jsonb_array_length(gift_events || jsonb_build_array(event)) - 100), updated_at = now() WHERE id = 1;
$$;
REVOKE ALL ON FUNCTION public.append_server_gift(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.append_server_gift(jsonb) TO service_role;