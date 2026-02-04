-- Support queries table
CREATE TABLE IF NOT EXISTS public.support_queries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  query_type TEXT NOT NULL,
  message TEXT NOT NULL,
  ip TEXT,
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.support_queries ENABLE ROW LEVEL SECURITY;

-- Allow anyone (including unauthenticated) to insert support queries via service role (edge function).
-- No client-side direct access.
CREATE POLICY "No direct select on support queries"
  ON public.support_queries FOR SELECT
  USING (false);

CREATE POLICY "No direct insert on support queries"
  ON public.support_queries FOR INSERT
  WITH CHECK (false);

CREATE POLICY "No direct update on support queries"
  ON public.support_queries FOR UPDATE
  USING (false);

CREATE POLICY "No direct delete on support queries"
  ON public.support_queries FOR DELETE
  USING (false);
