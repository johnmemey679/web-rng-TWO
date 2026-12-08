CREATE TABLE public.server_state (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  luck_mult numeric NOT NULL DEFAULT 1,
  luck_until timestamptz,
  speed_mult numeric NOT NULL DEFAULT 1,
  speed_until timestamptz,
  weather text,
  weather_until timestamptz,
  announcement text,
  announcement_seq bigint NOT NULL DEFAULT 0,
  announced_at timestamptz,
  storm_seq bigint NOT NULL DEFAULT 0,
  storm_at timestamptz,
  storm_count integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.server_state TO anon, authenticated;
GRANT ALL ON public.server_state TO service_role;

ALTER TABLE public.server_state ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read server state"
ON public.server_state FOR SELECT
TO anon, authenticated
USING (true);

INSERT INTO public.server_state (id) VALUES (1);

ALTER PUBLICATION supabase_realtime ADD TABLE public.server_state;