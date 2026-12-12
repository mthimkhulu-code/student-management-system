// Configurable assessment setup and marks. Final grades are calculated by the backend.
import { h, icon, toast, mark, fmtDate } from '../dom.js';
import { api } from '../api.js';
import { openForm, stamp, confirmDialog } from '../ui.js';

const numberField = (name, label, max, hint) => ({
  name, label, type: 'number', min: 0, max, step: 'any', required: false, hint,
});

export function assessmentForm(course, assessment) {
  openForm({
    title: assessment ? 'Edit assessment' : 'Add assessment',
    description: 'Assessment weights for ' + course.courseCode + ' may total up to 100%. A final grade is calculated once all assessments are marked and the total weight is 100%.',
    submitLabel: assessment ? 'Save assessment' : 'Add assessment',
    fields: [
      { name: 'name', label: 'Assessment name', required: true, maxlength: 100 },
      { name: 'weight', label: 'Weight (%)', type: 'number', min: 0.01, max: 100, step: '0.01', required: true, half: true },
      { name: 'maxMark', label: 'Maximum mark', type: 'number', min: 0.01, step: '0.01', required: true, half: true },
      { name: 'dueDate', label: 'Due date', type: 'date' },
    ],
    values: assessment || { weight: 10, maxMark: 100 },
    async onSubmit(v) {
      await api('/assessments' + (assessment ? '/' + assessment.assessmentId : ''), {
        method: assessment ? 'PUT' : 'POST',
        body: { ...v, courseId: course.courseId },
      });
      toast(assessment ? 'Assessment updated.' : 'Assessment added.', 'success');
      reload();
    },
  });
}

export async function openEnrollmentMarks(enrolment) {
  try {
    const [assessments, marks] = await Promise.all([
      api('/assessments/course/' + enrolment.courseId),
      api('/assessment-marks/enrollment/' + enrolment.enrollmentId),
    ]);
    if (!assessments.length) {
      toast('Add assessments to this course before entering marks.', 'info');
      return;
    }

    const existing = new Map(marks.map((m) => [m.assessmentId, m]));
    const fields = assessments.map((a) => numberField(
      'assessment_' + a.assessmentId,
      a.name + ' (' + a.weight + '%)',
      a.maxMark,
      'Out of ' + a.maxMark + (a.dueDate ? ' · Due ' + fmtDate(a.dueDate) : '')
    ));
    openForm({
      title: 'Assessment marks · ' + enrolment.student,
      description: enrolment.courseCode + ' · Enter or update each assessment mark. Leave a field blank to keep its current value.',
      submitLabel: 'Save marks',
      fields,
      values: Object.fromEntries(assessments.map((a) => [
        'assessment_' + a.assessmentId,
        existing.has(a.assessmentId) ? existing.get(a.assessmentId).markObtained : '',
      ])),
      after(controls) {
        const progress = h('div', { class: 'assessment-preview', 'aria-live': 'polite' });
        const paint = () => {
          const entered = assessments.filter((a) => controls['assessment_' + a.assessmentId].value.trim() !== '').length;
          const totalWeight = assessments.reduce((sum, a) => sum + Number(a.weight), 0);
          progress.replaceChildren(
            h('strong', {}, entered + ' of ' + assessments.length + ' assessments entered'),
            h('span', {}, totalWeight === 100 ? 'The course is configured for a 100% final grade.' : 'Current assessment weights total ' + totalWeight + '%.')
          );
        };
        assessments.forEach((a) => controls['assessment_' + a.assessmentId].addEventListener('input', paint));
        paint();
        return progress;
      },
      async onSubmit(values) {
        let changed = 0;
        for (const a of assessments) {
          const raw = values['assessment_' + a.assessmentId];
          if (raw === null || raw === '') continue;
          const previous = existing.get(a.assessmentId);
          const saved = await api('/assessment-marks' + (previous ? '/' + previous.assessmentMarkId : ''), {
            method: previous ? 'PUT' : 'POST',
            body: {
              assessmentId: a.assessmentId,
              enrollmentId: enrolment.enrollmentId,
              markObtained: raw,
            },
          });
          existing.set(a.assessmentId, saved);
          changed++;
        }
        if (!changed) throw new Error('Enter at least one mark before saving.');
        toast('Assessment marks saved. The final grade is recalculated automatically.', 'success');
        reload();
      },
    });
  } catch (error) {
    toast(error.message, 'error');
  }
}

export function assessmentList({ course, assessments, studentMarks = [], student = false, canEdit = false, canDelete = false }) {
  if (!assessments.length) {
    return h('div', { class: 'assessment-empty' },
      h('div', { class: 'assessment-empty-mark' }, icon('clipboard', 28)),
      h('h3', {}, 'Your assessment plan starts here'),
      h('p', {}, student ? 'Your lecturer has not published assessments for this course yet.' : 'Create the assessments that make up this course grade. Their weights must add up to 100% before a final grade can be calculated.'),
      canEdit ? h('button', { type: 'button', class: 'btn', onclick: () => assessmentForm(course) }, icon('plus', 16), 'Create first assessment') : null);
  }

  const markByAssessment = new Map(studentMarks.map((m) => [m.assessmentId, m]));
  const totalWeight = assessments.reduce((sum, a) => sum + Number(a.weight), 0);
  return h('div', { class: 'assessment-workspace' },
    h('div', { class: 'assessment-summary' },
      h('div', {}, h('span', { class: 'eyebrow' }, 'Assessment structure'), h('strong', {}, assessments.length + ' components')),
      h('div', { class: 'assessment-weight' + (Math.round(totalWeight * 100) / 100 === 100 ? ' complete' : '') },
        h('strong', {}, totalWeight + '%'), h('span', {}, Math.round(totalWeight * 100) / 100 === 100 ? 'Weight allocated' : 'Weight allocated · ' + (100 - totalWeight) + '% remaining')),
      canEdit ? h('button', { type: 'button', class: 'btn', onclick: () => assessmentForm(course) }, icon('plus', 15), 'Add assessment') : null),
    h('div', { class: 'assessment-list' }, assessments.map((a, index) => {
      const result = markByAssessment.get(a.assessmentId);
      const actions = [];
      if (canEdit) actions.push(h('button', { type: 'button', class: 'btn secondary small', onclick: () => assessmentForm(course, a) }, icon('edit', 14), 'Edit'));
      if (canDelete) actions.push(h('button', { type: 'button', class: 'btn ghost danger small', onclick: () => confirmDialog({
        title: 'Delete ' + a.name + '?',
        message: 'This removes this assessment and its marks from every enrolment in the course. Grades will be recalculated.',
        confirmLabel: 'Delete assessment',
        danger: true,
        onConfirm: async () => { await api('/assessments/' + a.assessmentId, { method: 'DELETE' }); toast('Assessment deleted.', 'success'); reload(); },
      }) }, icon('trash', 14)));
      return h('article', { class: 'assessment-card' },
        h('div', { class: 'assessment-index' }, String(index + 1).padStart(2, '0')),
        h('div', { class: 'assessment-main' },
          h('div', { class: 'assessment-title-row' }, h('h3', {}, a.name), h('span', { class: 'weight-chip' }, a.weight + '%')),
          h('div', { class: 'assessment-meta' }, h('span', {}, 'Out of ' + a.maxMark), h('span', {}, a.dueDate ? 'Due ' + fmtDate(a.dueDate) : 'No due date')),
          student ? h('div', { class: 'assessment-result' },
            result ? h('strong', {}, mark(result.markObtained) + ' / ' + mark(result.maxMark)) : h('span', { class: 'muted' }, 'Not marked yet'),
            result ? h('span', {}, mark((Number(result.markObtained) / Number(result.maxMark)) * 100) + '% achieved') : null) : null),
        actions.length ? h('div', { class: 'assessment-actions' }, actions) : null);
    })));
}
