import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { cleanCourse, EXAM_SESSIONS, simplify, subjectColumns } from './subjects';

it('writes a course the same way every time', () => {
  expect(cleanCourse('  droit  PENAL ')).toBe('Droit pénal');
  expect(cleanCourse('droits de l’homme et libertés publiques')).toBe("Droits de l'homme et libertés publiques");
  expect(cleanCourse('anatomie')).toBe('Anatomie');
  expect(cleanCourse('  ')).toBe('');
});
it('keeps no assignment on a thesis', () => {
  const subject = { course: 'Droit fiscal', assignment: ' Énoncé ', examSession: 'Autre' };
  expect(subjectColumns(subject, 'Mémoire')).toEqual({ course: 'Droit fiscal', assignment: null, exam_session: null });
  expect(subjectColumns(subject, 'Dissertation')).toEqual({ course: 'Droit fiscal', assignment: 'Énoncé', exam_session: 'Autre' });
});
it('uses the sessions accepted by the database', () => {
  const sql = readFileSync('drizzle/migrations/0013_work_subject.sql', 'utf8');
  expect(sql).toContain(EXAM_SESSIONS.map((session) => `'${session}'`).join(', '));
  expect(simplify("L’État")).toBe("l'etat");
});
