// The three role dashboards. Every figure comes from the API; nothing is invented.
import { h, icon, plural, mark, letterFor, fmtDate } from '../dom.js';
import { load } from '../api.js';
import { panel, emptyState, gradeCounts, stamp, avatar } from '../ui.js';
import { statCard, statRow, columnChart, featureCard, share } from './widgets.js';
import { byId, groupCount, courseCard, fullName } from './kit.js';
import { openMarks } from './marks.js';
import { enrolStudents } from './enrol.js';

function todo(items) {
  const open = items.filter((i) => i.n > 0);
  if (!open.length) return h('div', { class: 'todo' }, h('div', { class: 'done' }, h('span', {}, 'Nothing needs attention right now.'), icon('check', 18)));
  return h('div', { class: 'todo' }, open.map((i) => h('a', { href: i.href }, h('span', { class: 't' }, i.label), h('span', { class: 'n' }, i.n))));
}

const isFinal = (g) => !!g && g.finalMark !== null && g.finalMark !== undefined;
const averageOf = (list) => (list.length ? list.reduce((s, g) => s + g.finalMark, 0) / list.length : null);

function passCard(done) {
  const passed = done.filter((g) => g.finalMark >= 50).length;
  return statCard({ iconName: 'award', value: done.length ? Math.round((passed / done.length) * 100) + '%' : '–', label: 'Pass rate',
    note: 'Passed', noteValue: passed + ' of ' + done.length, ratio: done.length ? passed / done.length : 0, tone: 'green', href: '#/grades' });
}

const gradeSummary = (done, list) => {
  const average = averageOf(done);
  return featureCard({ value: average === null ? '–' : mark(average) + '%', label: 'Average final mark', badge: plural(done.length, 'result'), counts: gradeCounts(done), ...list });
};

/* ---------------- administrator ---------------- */

export async function adminDashboard({ me }) {
  const [students, lecturers, courses, enrolments, grades, programmes, departments] = await Promise.all([
    load.students(), load.lecturers(), load.courses(), load.enrolments(), load.grades(), load.programmes(), load.departments(),
  ]);
  const enrolled = groupCount(enrolments, 'studentId');
  const perCourse = groupCount(enrolments, 'courseId');
  const completeGrades = grades.filter(isFinal);
  const gradedPerCourse = groupCount(completeGrades, 'courseId');
  const gradedIds = new Set(completeGrades.map((g) => g.enrollmentId));
  const awaiting = enrolments.filter((e) => !gradedIds.has(e.enrollmentId)).length;
  const active = students.filter((s) => s.status === 'ACTIVE');
  const unenrolled = active.filter((s) => !enrolled.has(s.studentId)).length;
  const withCourse = students.filter((s) => enrolled.has(s.studentId)).length;
  const emptyCourses = courses.filter((c) => !perCourse.has(c.courseId)).length;

  const busiest = [...courses].sort((a, b) => (perCourse.get(b.courseId) || 0) - (perCourse.get(a.courseId) || 0)).slice(0, 8);
  const recent = [...enrolments].sort((a, b) => String(b.enrollmentDate).localeCompare(String(a.enrollmentDate)) || b.enrollmentId - a.enrollmentId).slice(0, 4);

  return {
    title: 'Dashboard', crumbs: [{ label: 'Dashboard' }], docTitle: 'Dashboard',
    content: h('div', { class: 'stack' },
      statRow([
        statCard({ iconName: 'users', value: students.length, label: 'Students', note: 'Enrolled in a course', noteValue: share(withCourse, students.length), ratio: withCourse / students.length, href: '#/students' }),
        statCard({ iconName: 'clipboard', value: completeGrades.length + '/' + enrolments.length, label: 'Final grades ready', note: 'Awaiting marks', noteValue: share(awaiting, enrolments.length), ratio: completeGrades.length / enrolments.length, tone: 'orange', href: '#/grades' }),
        passCard(completeGrades),
        statCard({ iconName: 'alert', value: unenrolled, label: 'Not enrolled', note: 'Of active students', noteValue: share(unenrolled, active.length), ratio: unenrolled / active.length, tone: 'red', href: '#/students' }),
      ]),
      h('div', { class: 'grid-main' },
        panel('Enrolments by course', busiest.length ? columnChart({
          series: [{ name: 'Enrolled', tone: 'muted' }, { name: 'Final grade ready', tone: 'blue' }],
          items: busiest.map((c) => ({ label: c.courseCode, href: '#/courses/' + c.courseId, values: [perCourse.get(c.courseId) || 0, gradedPerCourse.get(c.courseId) || 0] })),
        }) : emptyState({ title: 'No courses yet', text: 'Add a course to start enrolling students.', action: { label: 'Go to courses', href: '#/courses' } })),
        gradeSummary(completeGrades, { listTitle: 'Recent enrolments', empty: 'No enrolments yet.',
          rows: recent.map((e) => ({ title: e.student, sub: e.courseCode + ' · ' + e.course, end: fmtDate(e.enrollmentDate), href: '#/students/' + e.studentId })) })),
      h('div', { class: 'grid-2' },
        panel('Needs attention', todo([
          { n: awaiting, label: plural(awaiting, 'enrolment') + ' waiting for marks', href: '#/grades' },
          { n: unenrolled, label: plural(unenrolled, 'active student') + ' not enrolled in any course', href: '#/students' },
          { n: emptyCourses, label: plural(emptyCourses, 'course') + ' with no students', href: '#/courses' },
        ])),
        panel('Institution', h('div', { class: 'todo' }, [
          ['Lecturers', lecturers.length, '#/lecturers'], ['Courses', courses.length, '#/courses'], ['Programmes', programmes.length, '#/programmes'],
          ['Departments', departments.length, '#/departments'], ['Enrolments', enrolments.length, '#/enrolments'],
        ].map(([label, n, href]) => h('a', { href }, h('span', { class: 't' }, label), h('b', {}, n))))))),
  };
}

/* ---------------- lecturer ---------------- */

export async function lecturerDashboard({ me }) {
  const [courses, enrolments, grades] = await Promise.all([load.myCourses(), load.enrolments(), load.grades()]);
  const gradeByEnrol = byId(grades, 'enrollmentId');
  const completeGrades = grades.filter(isFinal);
  const enrolPerCourse = groupCount(enrolments, 'courseId');
  const gradedPerCourse = groupCount(completeGrades, 'courseId');
  const waiting = enrolments.filter((e) => !isFinal(gradeByEnrol.get(e.enrollmentId)));
  const people = new Set(enrolments.map((e) => e.studentId));
  const unfinished = new Set(waiting.map((e) => e.studentId));
  const finished = people.size - unfinished.size;
  const total = enrolments.length;

  return {
    title: 'Dashboard', crumbs: [{ label: 'Dashboard' }], docTitle: 'Dashboard',
    actions: courses.length ? h('button', { type: 'button', class: 'btn', onclick: () => enrolStudents({ me }) }, icon('plus', 16), 'Enrol students') : null,
    content: h('div', { class: 'stack' },
      statRow([
        statCard({ iconName: 'users', value: people.size, label: 'Students', note: 'All grades ready', noteValue: share(finished, people.size), ratio: finished / people.size, href: '#/students' }),
        statCard({ iconName: 'clipboard', value: completeGrades.length + '/' + total, label: 'Final grades ready', note: 'Marking done', noteValue: (total ? Math.round((completeGrades.length / total) * 100) : 0) + '%', ratio: completeGrades.length / total, tone: 'orange', href: '#/grades' }),
        passCard(completeGrades),
        statCard({ iconName: 'alert', value: waiting.length, label: 'Waiting for marks', note: 'Still to finish', noteValue: share(waiting.length, total), ratio: waiting.length / total, tone: 'red', href: '#/grades' }),
      ]),
      h('div', { class: 'grid-main' },
        panel('Marking progress by course', courses.length ? columnChart({
          series: [{ name: 'Enrolled', tone: 'muted' }, { name: 'Final grade ready', tone: 'blue' }],
          items: courses.map((c) => ({ label: c.courseCode, href: '#/courses/' + c.courseId, values: [enrolPerCourse.get(c.courseId) || 0, gradedPerCourse.get(c.courseId) || 0] })),
        }) : emptyState({ iconName: 'book', title: 'No courses assigned', text: 'An administrator assigns courses to lecturers. They will appear here.' })),
        gradeSummary(completeGrades, { listTitle: 'My courses', empty: 'No courses assigned yet.',
          rows: courses.map((c) => {
            const n = enrolPerCourse.get(c.courseId) || 0;
            return { tile: c.courseCode.replace(/^\D+/, '').slice(0, 4) || c.courseCode.slice(0, 3), title: c.courseName, sub: c.courseCode + ' · ' + plural(n, 'student'), end: n ? (gradedPerCourse.get(c.courseId) || 0) + '/' + n : '–', href: '#/courses/' + c.courseId };
          }) })),
      panel('Waiting for marks', waiting.length ? h('div', { class: 'rows' }, waiting.slice(0, 6).map((e) => h('div', { class: 'row' },
        avatar(e.student), h('span', { class: 'grow' }, h('span', { class: 't' }, e.student), h('span', { class: 's' }, e.courseCode + ' · ' + e.studentNumber)),
        h('button', { type: 'button', class: 'btn secondary small', onclick: () => openMarks({ enrolment: e }) }, 'Enter marks'))))
        : emptyState({ iconName: 'check', title: 'All caught up', text: total ? 'Every enrolled student has marks.' : 'No students are enrolled in your courses yet.' }),
      { subtitle: waiting.length > 6 ? 'Showing 6 of ' + waiting.length : null, action: waiting.length > 6 ? h('a', { class: 'btn ghost small', href: '#/grades' }, 'See all') : null })),
  };
}

/* ---------------- student ---------------- */

export async function studentDashboard({ me }) {
  const [student, enrolments, grades, courses, programmes] = await Promise.all([
    load.student(me.studentId), load.enrolments(), load.grades(), load.myCourses(), load.programmes().catch(() => []),
  ]);
  const courseById = byId(courses, 'courseId');
  const gradeByEnrol = byId(grades, 'enrollmentId');
  const programme = programmes.find((p) => p.programId === student.programId);
  const graded = grades.filter(isFinal);
  const average = averageOf(graded);
  const credits = (id) => (courseById.get(id) ? courseById.get(id).credits : 0);
  const totalCredits = enrolments.reduce((s, e) => s + credits(e.courseId), 0);
  const passedCredits = graded.filter((g) => g.finalMark >= 50).reduce((s, g) => s + credits(g.courseId), 0);
  const pending = enrolments.length - graded.length;

  const cards = enrolments.map((e) => {
    const c = courseById.get(e.courseId) || { courseId: e.courseId, courseCode: e.courseCode, courseName: e.course };
    const g = gradeByEnrol.get(e.enrollmentId);
    return courseCard(c, { left: c.credits ? c.credits + ' credits' : '', right: isFinal(g) ? h('span', { class: 'split', style: 'gap:.5rem' }, mark(g.finalMark) + '%', stamp(g.letterGrade)) : 'Awaiting final grade' });
  });

  return {
    title: 'Dashboard', crumbs: [{ label: 'Dashboard' }], docTitle: 'Dashboard',
    content: h('div', { class: 'stack' },
      statRow([
        statCard({ iconName: 'award', value: average === null ? '–' : mark(average) + '%', label: 'Average mark', note: 'Letter grade', noteValue: average === null ? '–' : letterFor(average), ratio: (average || 0) / 100, href: '#/grades' }),
        statCard({ iconName: 'check', value: passedCredits + '/' + totalCredits, label: 'Credits passed', note: 'Of enrolled credits', noteValue: (totalCredits ? Math.round((passedCredits / totalCredits) * 100) : 0) + '%', ratio: passedCredits / totalCredits, tone: 'green' }),
        statCard({ iconName: 'clipboard', value: graded.length + '/' + enrolments.length, label: 'Final grades', note: 'Still to come', noteValue: pending, ratio: graded.length / enrolments.length, tone: 'orange', href: '#/grades' }),
        statCard({ iconName: 'cap', value: programme ? student.yearLevel + '/' + programme.duration : student.yearLevel, label: 'Year of study', note: 'Status', noteValue: student.status.charAt(0) + student.status.slice(1).toLowerCase(), ratio: programme ? student.yearLevel / programme.duration : 0 }),
      ]),
      h('div', { class: 'grid-main' },
        panel('Final marks by course', enrolments.length ? columnChart({
          series: [{ name: 'Final mark', tone: 'blue' }], max: 100, suffix: '%', emptyNote: 'In progress',
          items: enrolments.map((e) => { const g = gradeByEnrol.get(e.enrollmentId); return { label: e.courseCode, href: '#/courses/' + e.courseId, values: [isFinal(g) ? Math.round(g.finalMark * 10) / 10 : null] }; }),
        }) : emptyState({ iconName: 'book', title: 'Not enrolled yet', text: 'You are not enrolled in any courses. Contact your administrator if this looks wrong.' })),
        gradeSummary(graded, { listTitle: 'Latest results', empty: 'Marks appear here when your lecturers enter them.',
          rows: graded.slice(0, 4).map((g) => ({ tile: g.letterGrade, title: g.course, sub: 'Final mark ' + mark(g.finalMark) + '%', end: '', href: '#/courses/' + g.courseId })) })),
      h('section', { class: 'panel', 'aria-label': 'Your details' }, h('div', { class: 'panel-body profile-strip' }, avatar(fullName(student), true),
        h('div', { class: 'facts' },
          h('div', { class: 'fact' }, h('span', {}, 'Name'), h('strong', {}, fullName(student))),
          h('div', { class: 'fact' }, h('span', {}, 'Student number'), h('strong', {}, student.studentNumber)),
          h('div', { class: 'fact' }, h('span', {}, 'Programme'), h('strong', {}, student.program || '–'))))),
      cards.length ? h('section', { 'aria-labelledby': 'my-courses' }, h('h2', { id: 'my-courses', class: 'section-title' }, 'My courses'), h('div', { class: 'grid-3' }, cards)) : null),
  };
}
