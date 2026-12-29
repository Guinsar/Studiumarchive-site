ALTER TABLE public.documents
  ADD COLUMN IF NOT EXISTS is_verified boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS verified_at timestamptz,
  ADD COLUMN IF NOT EXISTS verified_by uuid;

CREATE INDEX IF NOT EXISTS idx_documents_is_verified ON public.documents (is_verified);
CREATE INDEX IF NOT EXISTS idx_documents_user_id ON public.documents (user_id);