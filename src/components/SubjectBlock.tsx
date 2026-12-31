interface SubjectBlockProps {
  doc: { course?: string | null; assignment?: string | null; exam_session?: string | null; year?: number | null };
}

/** L'énoncé auquel répond un travail. Rien ne s'affiche s'il n'est pas renseigné. */
export const SubjectBlock = ({ doc }: SubjectBlockProps) => {
  if (!doc.assignment) return null;
  const origin = [doc.course, doc.exam_session !== 'Autre' && doc.exam_session, doc.year].filter(Boolean).join(', ');
  return (
    <section className="forme-fiche bg-[#fff3cf] p-5 text-[#1e2a5e]">
      <h2 className="font-display text-lg font-semibold !text-[#1e2a5e]">Le sujet</h2>
      {origin && <p className="text-sm">{origin}</p>}
      <p className="mt-2 whitespace-pre-wrap break-words">{doc.assignment}</p>
    </section>
  );
};
