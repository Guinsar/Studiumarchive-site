import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { answersSubject, EXAM_SESSIONS, hasSubject, LAW_COURSES, type SubjectValue } from '@/lib/subjects';

interface SubjectFieldsProps {
  idPrefix: string;
  value: SubjectValue;
  onChange: (value: SubjectValue) => void;
  workType: string;
  domain: string;
  /** Au dépôt, la matière et l'énoncé sont demandés selon le type de travail. */
  required?: boolean;
}

/** Matière, énoncé et session d'un travail. */
export const SubjectFields = ({ idPrefix, value, onChange, workType, domain, required = false }: SubjectFieldsProps) => {
  const needsCourse = required && hasSubject(workType) && workType !== 'Autre';
  const needsAssignment = required && answersSubject(workType);
  const label = 'text-academic-navy font-medium';

  return (
    <fieldset className="grid min-w-0 gap-4 md:grid-cols-2">
      <legend className="mb-3 font-display text-xl font-semibold text-academic-navy">
        {hasSubject(workType) ? 'Le sujet' : 'La matière'}
      </legend>
      <div className="space-y-2">
        <Label htmlFor={`${idPrefix}-course`} className={label}>Matière{needsCourse && ' *'}</Label>
        <Input
          id={`${idPrefix}-course`}
          list={domain === 'Droit' ? `${idPrefix}-courses` : undefined}
          value={value.course}
          onChange={(e) => onChange({ ...value, course: e.target.value })}
          placeholder="Droit administratif, droit pénal…"
          maxLength={80}
          required={needsCourse}
          autoComplete="off"
        />
        <datalist id={`${idPrefix}-courses`}>
          {LAW_COURSES.map((course) => <option key={course} value={course} />)}
        </datalist>
      </div>
      {hasSubject(workType) && (
        <>
          <div className="space-y-2">
            <Label htmlFor={`${idPrefix}-session`} className={label}>Session</Label>
            <select
              id={`${idPrefix}-session`}
              value={value.examSession}
              onChange={(e) => onChange({ ...value, examSession: e.target.value })}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-base md:text-sm"
            >
              <option value="">Je ne sais pas</option>
              {EXAM_SESSIONS.map((session) => <option key={session}>{session}</option>)}
            </select>
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor={`${idPrefix}-assignment`} className={label}>Énoncé{needsAssignment && ' *'}</Label>
            <Textarea
              id={`${idPrefix}-assignment`}
              value={value.assignment}
              onChange={(e) => onChange({ ...value, assignment: e.target.value })}
              placeholder="Recopiez le sujet tel qu'il a été donné"
              rows={4}
              maxLength={6000}
              required={needsAssignment}
              aria-describedby={`${idPrefix}-hint`}
            />
            <p id={`${idPrefix}-hint`} className="text-sm text-academic-slate">
              Si c'est un devoir en cours, attendez qu'il soit rendu avant de déposer votre copie.
            </p>
          </div>
        </>
      )}
    </fieldset>
  );
};
