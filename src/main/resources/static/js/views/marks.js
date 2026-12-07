// The marks dialog, shared by the course workspace, the marks page and the dashboards.
import { h, toast, letterFor, mark, reload } from '../dom.js';
import { api } from '../api.js';
import { openForm, stamp } from '../ui.js';

export const finalOf = (a, t, e) => Math.round((a * 0.3 + t * 0.3 + e * 0.4) * 100) / 100;

/** enrolment: {enrollmentId, student, courseCode, course}; grade: existing grade or undefined. */
export function openMarks({ enrolment, grade, onSaved }) {
  const number = (name, label, hint) => ({ name, label, type: 'number', min: 0, max: 100, step: 'any', required: true, half: true, hint });
  openForm({
    title: (grade ? 'Edit marks for ' : 'Enter marks for ') + enrolment.student,
    description: enrolment.courseCode + ' · ' + enrolment.course + '. Each mark is out of 100.',
    submitLabel: 'Save marks',
    fields: [number('assignmentMark', 'Assignment', '30% of the final mark'), number('testMark', 'Test', '30% of the final mark'), number('examMark', 'Exam', '40% of the final mark')],
    values: grade ? { assignmentMark: grade.assignmentMark, testMark: grade.testMark, examMark: grade.examMark } : {},
    after(controls) {
      const result = h('strong', {}, '–');
      const letter = h('span');
      const box = h('div', { class: 'mark-preview', 'aria-live': 'polite' }, h('span', {}, 'Final mark so far'), h('div', { class: 'split', style: 'gap:.6rem' }, result, letter));
      const paint = () => {
        const v = ['assignmentMark', 'testMark', 'examMark'].map((n) => controls[n].value.trim());
        const ok = v.every((x) => x !== '' && !Number.isNaN(Number(x)) && Number(x) >= 0 && Number(x) <= 100);
        const f = ok ? finalOf(Number(v[0]), Number(v[1]), Number(v[2])) : null;
        result.textContent = mark(f);
        letter.replaceChildren(f === null ? '' : stamp(letterFor(f)));
      };
      for (const n of ['assignmentMark', 'testMark', 'examMark']) controls[n].addEventListener('input', paint);
      paint();
      return box;
    },
    async onSubmit(v) {
      await api('/grades' + (grade ? '/' + grade.gradeId : ''), {
        method: grade ? 'PUT' : 'POST',
        body: { enrollmentId: enrolment.enrollmentId, assignmentMark: v.assignmentMark, testMark: v.testMark, examMark: v.examMark },
      });
      toast('Marks saved for ' + enrolment.student + '.', 'success');
      (onSaved || reload)();
    },
  });
}
