// The student's own grades page.
import { h, mark, plural, letterFor } from '../dom.js';
import { load } from '../api.js';
import { panel, emptyState, dataTable, stamp, ring } from '../ui.js';
import { byId } from './kit.js';

export async function myGrades({ me }) {
  const [enrolments, grades, courses] = await Promise.all([load.enrolments(), load.grades(), load.myCourses()]);
  const gradeByEnrol = byId(grades, 'enrollmentId');
  const courseById = byId(courses, 'courseId');
  const rows = enrolments.map((e) => ({ ...e, grade: gradeByEnrol.get(e.enrollmentId), credits: (courseById.get(e.courseId) || {}).credits }));
  const done = rows.filter((r) => r.grade);
  const avg = done.length ? done.reduce((s, r) => s + r.grade.finalMark, 0) / done.length : null;
  const summary = done.length ? h('section', { class: 'panel', 'aria-label': 'Summary' }, h('div', { class: 'panel-body split' },
    ring({ value: avg / 100, centre: mark(avg) + '%', caption: 'average' }), h('div', {}, stamp(letterFor(avg), true), h('p', { class: 'muted', style: 'margin-top:.5rem' }, 'Across ' + plural(done.length, 'graded course') + ' of ' + rows.length + '.')))) : null;
  const num = (k) => ({ key: k, label: { assignmentMark: 'Assignment', testMark: 'Test', examMark: 'Exam' }[k], cls: 'num', render: (r) => (r.grade ? mark(r.grade[k]) : h('span', { class: 'muted' }, '–')) });
  return {
    title: 'My grades', subtitle: 'Final mark is 30% assignment, 30% test and 40% exam.', crumbs: [{ label: 'My grades' }],
    content: h('div', { class: 'stack' }, summary, dataTable({
      id: 'my-grades', rows, pageSize: 20, caption: 'My grades', rowHref: (r) => '#/courses/' + r.courseId,
      columns: [
        { key: 'course', label: 'Course', primary: true, sortValue: (r) => r.courseCode, render: (r) => h('span', { class: 'cell-person' }, h('span', {}, r.courseCode, h('small', {}, r.course))) },
        num('assignmentMark'), num('testMark'), num('examMark'),
        { key: 'final', label: 'Final', cls: 'num', sortValue: (r) => (r.grade ? r.grade.finalMark : -1), render: (r) => (r.grade ? mark(r.grade.finalMark) + '%' : h('span', { class: 'muted' }, 'Awaiting marks')) },
        { key: 'grade', label: 'Grade', render: (r) => stamp(r.grade && r.grade.letterGrade) },
      ],
      empty: { iconName: 'award', title: 'No courses yet', text: 'Your grades appear here once you are enrolled and marks are entered.' },
    })),
  };
}
