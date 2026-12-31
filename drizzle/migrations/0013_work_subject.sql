-- Le sujet d'un travail : matière, énoncé et session. Tout est facultatif côté base.
ALTER TABLE public.documents
  ADD COLUMN IF NOT EXISTS course text,
  ADD COLUMN IF NOT EXISTS assignment text,
  ADD COLUMN IF NOT EXISTS exam_session text;
ALTER TABLE public.documents
  DROP CONSTRAINT IF EXISTS documents_course_check,
  DROP CONSTRAINT IF EXISTS documents_assignment_check,
  DROP CONSTRAINT IF EXISTS documents_exam_session_check;
ALTER TABLE public.documents
  ADD CONSTRAINT documents_course_check CHECK (char_length(course) BETWEEN 1 AND 80),
  ADD CONSTRAINT documents_assignment_check CHECK (char_length(assignment) BETWEEN 1 AND 6000),
  ADD CONSTRAINT documents_exam_session_check CHECK (exam_session IN
    ('Travaux dirigés', 'Contrôle continu', 'Première session', 'Deuxième session', 'Autre'));
CREATE INDEX IF NOT EXISTS idx_documents_course ON public.documents (course);

-- Mêmes droits que le titre : l'auteur remplit et corrige sa propre fiche.
GRANT INSERT (course, assignment, exam_session), UPDATE (course, assignment, exam_session)
  ON public.documents TO authenticated;

NOTIFY pgrst, 'reload schema';
