// Courses as workspaces: overview, students and marks, shown according to the signed-in role.
import { h, icon, toast, plural, mark, fmtDate, reload } from '../dom.js';
import { api, load } from '../api.js';
import { panel, emptyState, dataTable, stamp, statusPill, progress, gradeColumns, gradeCounts, openForm, confirmDialog } from '../ui.js';
import { byId, groupCount, courseCard, details, fullName, personCell, selectField, toolbarEnd } from './kit.js';
import { openMarks } from './marks.js';
import { courseForm } from './admin.js';

/* ---------- lists for lecturers and students ---------- */

export async function courseCards({ me }) {
  const staff = me.role === 'LECTURER';
  const [courses, enrolments, grades] = await Promise.all([load.myCourses(), load.enrolments(), load.grades()]);
  const enrolPer = groupCount(enrolments, 'courseId');
  const gradedPer = groupCount(grades, 'courseId');
  const gradeByEnrol = byId(grades, 'enrollmentId');
  const cards = courses.map((c) => {
    if (staff) {
      const n = enrolPer.get(c.courseId) || 0, g = gradedPer.get(c.courseId) || 0;
      return courseCard(c, { bar: n ? progress(g / n) : null, left: plural(n, 'student'), right: n ? g + ' of ' + n + ' marked' : 'No students yet' });
    }
    const e = enrolments.find((x) => x.courseId === c.courseId);
    const g = e && gradeByEnrol.get(e.enrollmentId);
    return courseCard(c, { left: c.credits + ' credits · Semester ' + c.semester, right: g ? h('span', { class: 'split', style: 'gap:.5rem' }, mark(g.finalMark) + '%', stamp(g.letterGrade)) : 'Awaiting marks' });
  });
  return {
    title: 'My courses', subtitle: staff ? 'The courses you teach.' : 'The courses you are enrolled in.', crumbs: [{ label: 'My courses' }],
    content: cards.length ? h('div', { class: 'grid-3' }, cards) : emptyState({ iconName: 'book', title: staff ? 'No courses assigned' : 'Not enrolled yet',
      text: staff ? 'An administrator assigns courses to lecturers. They will appear here.' : 'You are not enrolled in any courses. Contact your administrator if this looks wrong.' }),
  };
}

/* ---------- the workspace ---------- */

export async function courseDetail({ me, id, sub }) {
  const admin = me.role === 'ADMIN', student = me.role === 'STUDENT';
  const [course, allEnrolments, grades] = await Promise.all([api('/courses/' + id), load.enrolments(), load.grades()]);
  const gradeByEnrol = byId(grades, 'enrollmentId');
  const rows = allEnrolments.filter((e) => e.courseId === course.courseId).map((e) => ({ ...e, grade: gradeByEnrol.get(e.enrollmentId) }));
  const graded = rows.filter((r) => r.grade);

  let teachers = null;
  if (admin) {
    const lecturers = await load.lecturers();
    if (lecturers.length <= 50) {
      const links = await Promise.all(lecturers.map((l) => api('/lecturers/' + l.lecturerId + '/courses').then((ids) => ({ l, ids }))));
      teachers = links.filter((x) => x.ids.includes(course.courseId)).map((x) => x.l);
    }
  }

  const base = '#/courses/' + course.courseId;
  const tabs = [['', 'Overview'], ...(student ? [['marks', 'My marks']] : [['students', 'Students', rows.length], ['marks', 'Marks']])];
  const current = tabs.some((t) => t[0] === (sub || '')) ? (sub || '') : '';

  const hero = h('div', { class: 'hero' },
    h('div', { class: 'page-head' },
      h('div', {}, h('span', { class: 'code' }, course.courseCode), h('h1', {}, course.courseName),
        h('div', { class: 'meta' }, h('span', {}, course.credits + ' credits'), h('span', {}, 'Semester ' + course.semester), h('span', {}, course.department || 'No department'))),
      admin ? h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn secondary', onclick: () => courseForm({ course }) }, icon('edit', 16), 'Edit course')) : null),
    h('nav', { class: 'tabs', 'aria-label': 'Course sections' }, tabs.map(([key, label, count]) =>
      h('a', { href: base + (key ? '/' + key : ''), 'aria-current': key === current ? 'page' : null }, label, count !== undefined ? h('span', { class: 'badge' }, count) : null))));

  const crumbs = [{ label: 'Courses', href: '#/courses' }, { label: course.courseCode }];
  const docTitle = course.courseCode;
  let content;
  if (current === 'students') content = studentsTab({ me, course, rows });
  else if (current === 'marks') content = student ? myMarks(rows[0]) : marksTab({ rows });
  else content = overview({ me, course, rows, graded, teachers, grades: graded.map((r) => r.grade) });
  return { title: course.courseName, hero, content, crumbs, docTitle };
}

function overview({ me, course, rows, graded, teachers, grades }) {
  const student = me.role === 'STUDENT';
  const about = panel('About this course', h('div', { class: 'stack', style: 'gap:var(--s4)' },
    course.description ? h('p', { style: 'white-space:pre-line' }, course.description) : h('p', { class: 'muted' }, 'No description has been added for this course.'),
    details([
      ['Course code', course.courseCode], ['Credits', course.credits], ['Semester', course.semester], ['Department', course.department],
      ['Taught by', me.role === 'ADMIN' ? (teachers ? (teachers.length ? teachers.map(fullName).join(', ') : 'No lecturer assigned') : null) : me.role === 'LECTURER' ? 'You' : null],
    ])));
  if (student) {
    const r = rows[0];
    return h('div', { class: 'grid-2' }, about, myMarks(r));
  }
  const progressPanel = panel('Progress', h('div', { class: 'stack' },
    rows.length ? h('div', {}, h('div', { class: 'muted', style: 'font-size:var(--fs-sm);margin-bottom:.4rem' }, graded.length + ' of ' + plural(rows.length, 'student') + ' marked'), progress(graded.length / rows.length))
      : emptyState({ iconName: 'users', title: 'No students yet', text: me.role === 'ADMIN' ? 'Enrol students from the Students tab.' : 'An administrator enrols students in courses.' }),
    grades.length ? gradeColumns(gradeCounts(grades)) : null));
  return h('div', { class: 'grid-2' }, about, progressPanel);
}

function myMarks(row) {
  if (!row || !row.grade) {
    return panel('My marks', emptyState({ iconName: 'award', title: 'Awaiting marks', text: 'Your lecturer has not entered marks for this course yet.' }));
  }
  const g = row.grade;
  const line = (label, weight, value) => h('tr', {}, h('th', { scope: 'row' }, label, h('small', { class: 'muted', style: 'display:block;font-weight:400' }, weight)), h('td', { class: 'num' }, mark(value) + '%'));
  return panel('My marks', h('div', { class: 'stack' },
    h('div', { class: 'split' }, h('strong', { style: 'font:600 var(--fs-2xl) var(--font-display)' }, mark(g.finalMark) + '%'), stamp(g.letterGrade, true)),
    h('div', { class: 'table-scroll' }, h('table', { class: 'dt' }, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Component'), h('th', { scope: 'col', class: 'num' }, 'Mark'))),
      h('tbody', {}, line('Assignment', '30% of final', g.assignmentMark), line('Test', '30% of final', g.testMark), line('Exam', '40% of final', g.examMark))))),
  { subtitle: 'A is 75 and above, B 70, C 60, D 50. Below 50 is a fail.' });
}

function enrolDialog({ course, taken }) {
  load.students().then((students) => {
    const free = students.filter((s) => !taken.has(s.studentId));
    if (!free.length) { toast('Every student is already enrolled in this course.', 'info'); return; }
    openForm({
      title: 'Enrol a student', description: 'Add a student to ' + course.courseCode + ' · ' + course.courseName + '.', submitLabel: 'Enrol student',
      fields: [selectField('studentId', 'Student', free, 'studentId', (s) => fullName(s) + ' (' + s.studentNumber + ')')],
      async onSubmit(v) { await api('/enrollments', { method: 'POST', body: { studentId: v.studentId, courseId: course.courseId } }); toast('Student enrolled.', 'success'); reload(); },
    });
  }).catch((e) => toast(e.message, 'error'));
}
function studentsTab({ me, course, rows }) {
  const admin = me.role === 'ADMIN';
  const taken = new Set(rows.map((r) => r.studentId));
  const table = dataTable({
    id: 'course-students-' + course.courseId, rows, pageSize: 12, caption: 'Students enrolled in ' + course.courseCode,
    searchText: (r) => r.student + ' ' + r.studentNumber, searchPlaceholder: 'Search students', defaultSort: 'student',
    rowLabel: (r) => r.student, rowHref: (r) => '#/students/' + r.studentId,
    columns: [
      { key: 'student', label: 'Student', primary: true, sortValue: (r) => r.student, render: (r) => personCell(r.student, r.studentNumber) },
      { key: 'status', label: 'Enrolment', sortValue: (r) => r.status, render: (r) => h('span', { class: 'pill' }, r.status.charAt(0) + r.status.slice(1).toLowerCase()) },
      { key: 'date', label: 'Enrolled', sortValue: (r) => r.enrollmentDate, render: (r) => fmtDate(r.enrollmentDate) },
      { key: 'final', label: 'Final mark', cls: 'num', sortValue: (r) => (r.grade ? r.grade.finalMark : -1), render: (r) => (r.grade ? mark(r.grade.finalMark) + '%' : h('span', { class: 'muted' }, '–')) },
      { key: 'grade', label: 'Grade', render: (r) => stamp(r.grade && r.grade.letterGrade) },
    ],
    actions: (r) => [
      { label: r.grade ? 'Edit marks' : 'Enter marks', icon: 'edit', onClick: () => openMarks({ enrolment: r, grade: r.grade }) },
      ...(admin ? [{ divider: true }, { label: 'Remove from course', icon: 'trash', danger: true, onClick: () => confirmDialog({
        title: 'Remove ' + r.student + '?', message: 'They will be removed from ' + course.courseCode + (r.grade ? ' and their marks for this course are deleted.' : '.'),
        confirmLabel: 'Remove student', danger: true,
        onConfirm: async () => { await api('/enrollments/' + r.enrollmentId, { method: 'DELETE' }); toast('Student removed.', 'success'); reload(); } }) }] : []),
    ],
    empty: { iconName: 'users', title: 'No students enrolled', text: admin ? 'Enrol the first student to get started.' : 'An administrator enrols students in courses.', action: admin ? { label: 'Enrol a student', icon: 'plus', onClick: () => enrolDialog({ course, taken }) } : null },
  });
  return h('div', {}, admin ? toolbarEnd(h('button', { type: 'button', class: 'btn', onclick: () => enrolDialog({ course, taken }) }, icon('plus', 16), 'Enrol student')) : null, table);
}

function marksTab({ rows }) {
  return dataTable({
    id: 'course-marks', rows, pageSize: 12, caption: 'Marks',
    searchText: (r) => r.student + ' ' + r.studentNumber, searchPlaceholder: 'Search students', defaultSort: 'student', rowLabel: (r) => r.student,
    filters: [{ key: 'state', label: 'All students', options: [{ value: 'done', label: 'Marked' }, { value: 'todo', label: 'Waiting for marks' }], test: (r, v) => (v === 'done' ? !!r.grade : !r.grade) }],
    columns: [
      { key: 'student', label: 'Student', primary: true, sortValue: (r) => r.student, render: (r) => personCell(r.student, r.studentNumber) },
      ...[['assignmentMark', 'Assignment'], ['testMark', 'Test'], ['examMark', 'Exam']].map(([k, label]) => ({ key: k, label, cls: 'num', sortValue: (r) => (r.grade ? r.grade[k] : -1), render: (r) => (r.grade ? mark(r.grade[k]) : h('span', { class: 'muted' }, '–')) })),
      { key: 'final', label: 'Final', cls: 'num', sortValue: (r) => (r.grade ? r.grade.finalMark : -1), render: (r) => (r.grade ? mark(r.grade.finalMark) : h('span', { class: 'muted' }, '–')) },
      { key: 'grade', label: 'Grade', render: (r) => stamp(r.grade && r.grade.letterGrade) },
      { key: 'do', label: '', cls: 'end', render: (r) => h('button', { type: 'button', class: 'btn secondary small', onclick: () => openMarks({ enrolment: r, grade: r.grade }) }, r.grade ? 'Edit' : 'Enter marks') },
    ],
    empty: { iconName: 'award', title: 'No students to mark', text: 'Marks can be entered once students are enrolled in this course.' },
  });
}
