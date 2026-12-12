// The three role dashboards. Every figure comes from the API; nothing is invented.
import { h, icon, greeting, plural, mark, letterFor, fmtDate } from '../dom.js';
import { load } from '../api.js';
import { panel, emptyState, barList, gradeColumns, gradeCounts, counter, progress, ring, stamp, avatar } from '../ui.js';
import { byId, groupCount, courseCard, fullName } from './kit.js';
import { openMarks } from './marks.js';

function kpis(items) {
  return h('section', { class: 'panel kpis', 'aria-label': 'Overview' }, items.map(([label, n, href]) => {
    const value = h('strong');
    counter(value, n);
    return h(href ? 'a' : 'div', { class: 'kpi', href }, h('span', {}, label), value);
  }));
}

const hello = (name, text) => h('section', { class: 'greeting' },
  h('div', { class: 'greeting-copy' }, h('div', { class: 'eyebrow' }, 'Your academic workspace'), h('h1', {}, greeting(name)), h('p', {}, text)),
  h('div', { class: 'greeting-art', 'aria-hidden': 'true' },
    h('div', { class: 'art-disc' }), h('div', { class: 'art-card' }, icon('brand', 48)),
    h('span', { class: 'art-spark spark-one' }, '✳'), h('span', { class: 'art-spark spark-two' }, '✦')));

function todo(items) {
  const open = items.filter((i) => i.n > 0);
  if (!open.length) return h('div', { class: 'todo' }, h('div', { class: 'done' }, h('span', {}, 'Nothing needs attention right now.'), icon('check', 18)));
  return h('div', { class: 'todo' }, open.map((i) => h('a', { href: i.href }, h('span', { class: 't' }, i.label), h('span', { class: 'n' }, i.n))));
}

/* ---------------- administrator ---------------- */

export async function adminDashboard({ me }) {
  const [students, lecturers, courses, enrolments, grades, programmes, departments] = await Promise.all([
    load.students(), load.lecturers(), load.courses(), load.enrolments(), load.grades(), load.programmes(), load.departments(),
  ]);
  const enrolled = groupCount(enrolments, 'studentId');
  const perCourse = groupCount(enrolments, 'courseId');
  const completeGrades = grades.filter((g) => g.finalMark !== null && g.finalMark !== undefined);
  const gradedIds = new Set(completeGrades.map((g) => g.enrollmentId));
  const awaiting = enrolments.filter((e) => !gradedIds.has(e.enrollmentId)).length;
  const unenrolled = students.filter((s) => s.status === 'ACTIVE' && !enrolled.has(s.studentId)).length;
  const emptyCourses = courses.filter((c) => !perCourse.has(c.courseId)).length;

  const top = courses.map((c) => ({ label: c.courseCode, value: perCourse.get(c.courseId) || 0, href: '#/courses/' + c.courseId }))
    .sort((a, b) => b.value - a.value).slice(0, 6);
  const recent = [...enrolments].sort((a, b) => String(b.enrollmentDate).localeCompare(String(a.enrollmentDate)) || b.enrollmentId - a.enrollmentId).slice(0, 6);

  return {
    title: 'Dashboard', crumbs: [{ label: 'Dashboard' }], docTitle: 'Dashboard',
    hero: hello('', 'Here is where the institution stands today.'),
    content: h('div', { class: 'stack' },
      kpis([['Students', students.length, '#/students'], ['Lecturers', lecturers.length, '#/lecturers'], ['Courses', courses.length, '#/courses'],
        ['Programmes', programmes.length, '#/programmes'], ['Departments', departments.length, '#/departments'], ['Enrolments', enrolments.length, '#/enrolments']]),
      h('div', { class: 'grid-2' },
        panel('Needs attention', todo([
          { n: awaiting, label: plural(awaiting, 'enrolment') + ' waiting for marks', href: '#/grades' },
          { n: unenrolled, label: plural(unenrolled, 'active student') + ' not enrolled in any course', href: '#/students' },
          { n: emptyCourses, label: plural(emptyCourses, 'course') + ' with no students', href: '#/courses' },
        ])),
        panel('Enrolments by course', top.length ? barList(top) : emptyState({ title: 'No courses yet', text: 'Add a course to start enrolling students.', action: { label: 'Go to courses', href: '#/courses' } }),
          { subtitle: top.length ? 'The busiest courses' : null })),
      h('div', { class: 'grid-2' },
        panel('Grade distribution', completeGrades.length ? gradeColumns(gradeCounts(completeGrades)) : emptyState({ iconName: 'award', title: 'No marks yet', text: 'Distribution appears when marks are entered.' }),
          { subtitle: completeGrades.length + ' of ' + plural(enrolments.length, 'enrolment') + ' with final grades' }),
        panel('Recent enrolments', recent.length ? h('div', { class: 'rows' }, recent.map((e) => h('a', { class: 'row', href: '#/students/' + e.studentId },
          avatar(e.student), h('span', { class: 'grow' }, h('span', { class: 't' }, e.student), h('span', { class: 's' }, e.courseCode + ' · ' + e.course)),
          h('span', { class: 'end muted' }, fmtDate(e.enrollmentDate))))) : emptyState({ title: 'No enrolments yet', text: 'Enrol students in courses from the Enrolments page.', action: { label: 'Go to enrolments', href: '#/enrolments' } }),
          { subtitle: 'Latest by enrolment date' }))),
  };
}

/* ---------------- lecturer ---------------- */

export async function lecturerDashboard({ me }) {
  const [courses, enrolments, grades] = await Promise.all([load.myCourses(), load.enrolments(), load.grades()]);
  const gradeByEnrol = byId(grades, 'enrollmentId');
  const completeGrades = grades.filter((g) => g.finalMark !== null && g.finalMark !== undefined);
  const enrolPerCourse = groupCount(enrolments, 'courseId');
  const gradedPerCourse = groupCount(completeGrades, 'courseId');
  const waiting = enrolments.filter((e) => { const g = gradeByEnrol.get(e.enrollmentId); return !g || g.finalMark === null || g.finalMark === undefined; });
  const people = new Set(enrolments.map((e) => e.studentId)).size;

  const cards = courses.map((c) => {
    const n = enrolPerCourse.get(c.courseId) || 0;
    const g = gradedPerCourse.get(c.courseId) || 0;
    return courseCard(c, { bar: n ? progress(g / n) : null, left: plural(n, 'student'), right: n ? g + ' of ' + n + ' marked' : 'No students yet' });
  });

  return {
    title: 'Dashboard', crumbs: [{ label: 'Dashboard' }], docTitle: 'Dashboard',
    hero: hello('', 'Your courses and the marks still to enter.'),
    content: h('div', { class: 'stack' },
      kpis([['Courses taught', courses.length, '#/courses'], ['Students', people, '#/students'], ['Waiting for marks', waiting.length, '#/grades'], ['Final grades ready', completeGrades.length, '#/grades']]),
      h('div', { class: 'grid-2' },
        panel('Waiting for marks', waiting.length ? h('div', { class: 'rows' }, waiting.slice(0, 6).map((e) => h('div', { class: 'row' },
          avatar(e.student), h('span', { class: 'grow' }, h('span', { class: 't' }, e.student), h('span', { class: 's' }, e.courseCode + ' · ' + e.studentNumber)),
          h('button', { type: 'button', class: 'btn secondary small', onclick: () => openMarks({ enrolment: e }) }, 'Enter marks'))))
          : emptyState({ iconName: 'check', title: 'All caught up', text: enrolments.length ? 'Every enrolled student has marks.' : 'No students are enrolled in your courses yet.' }),
        { subtitle: waiting.length > 6 ? 'Showing 6 of ' + waiting.length : null, action: waiting.length > 6 ? h('a', { class: 'btn ghost small', href: '#/grades' }, 'See all') : null }),
        panel('Grade distribution', completeGrades.length ? gradeColumns(gradeCounts(completeGrades)) : emptyState({ iconName: 'award', title: 'No marks yet', text: 'Distribution appears when you enter marks.' }))),
      h('section', { 'aria-labelledby': 'my-courses' }, h('h2', { id: 'my-courses', style: 'font-size:var(--fs-lg);margin-bottom:var(--s3)' }, 'My courses'),
        cards.length ? h('div', { class: 'grid-3' }, cards) : emptyState({ iconName: 'book', title: 'No courses assigned', text: 'An administrator assigns courses to lecturers. They will appear here.' }))),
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
  const graded = grades.filter((g) => g.finalMark !== null && g.finalMark !== undefined);
  const average = graded.length ? graded.reduce((s, g) => s + g.finalMark, 0) / graded.length : null;
  const credits = (id) => (courseById.get(id) ? courseById.get(id).credits : 0);
  const totalCredits = enrolments.reduce((s, e) => s + credits(e.courseId), 0);
  const passedCredits = graded.filter((g) => g.finalMark >= 50).reduce((s, g) => s + credits(g.courseId), 0);

  const cards = enrolments.map((e) => {
    const c = courseById.get(e.courseId) || { courseId: e.courseId, courseCode: e.courseCode, courseName: e.course };
    const g = gradeByEnrol.get(e.enrollmentId);
    return courseCard(c, { left: c.credits ? c.credits + ' credits' : '', right: g && g.finalMark != null ? h('span', { class: 'split', style: 'gap:.5rem' }, mark(g.finalMark) + '%', stamp(g.letterGrade)) : 'Awaiting final grade' });
  });

  const overview = h('div', { class: 'split' },
    ring({ value: totalCredits ? passedCredits / totalCredits : 0, centre: passedCredits + '/' + totalCredits, caption: 'credits passed' }),
    h('div', { class: 'stack', style: 'gap:var(--s3);flex:1;min-width:11rem' },
      h('div', {}, h('div', { class: 'muted', style: 'font-size:var(--fs-sm)' }, 'Average mark'),
        average === null ? h('strong', { class: 'muted' }, 'No marks yet') : h('span', { class: 'split', style: 'gap:.6rem' }, h('strong', { style: 'font:600 var(--fs-xl) var(--font-display)' }, mark(average) + '%'), stamp(letterFor(average), true))),
      programme ? h('div', {}, h('div', { class: 'muted', style: 'font-size:var(--fs-sm);margin-bottom:.4rem' }, 'Year ' + student.yearLevel + ' of ' + programme.duration), progress(Math.min(1, student.yearLevel / programme.duration))) : null));

  return {
    title: 'Dashboard', crumbs: [{ label: 'Dashboard' }], docTitle: 'Dashboard',
    hero: hello(student.firstName, 'Your courses, marks and progress in one place.'),
    content: h('div', { class: 'stack' },
      h('section', { class: 'panel', 'aria-label': 'Your details' }, h('div', { class: 'panel-body profile-strip' }, avatar(fullName(student), true),
        h('div', { class: 'facts' },
          h('div', { class: 'fact' }, h('span', {}, 'Student number'), h('strong', {}, student.studentNumber)),
          h('div', { class: 'fact' }, h('span', {}, 'Programme'), h('strong', {}, student.program || '–')),
          h('div', { class: 'fact' }, h('span', {}, 'Year of study'), h('strong', {}, String(student.yearLevel))),
          h('div', { class: 'fact' }, h('span', {}, 'Status'), h('strong', {}, student.status.charAt(0) + student.status.slice(1).toLowerCase()))))),
      h('div', { class: 'grid-2' },
        panel('Academic overview', graded.length || totalCredits ? overview : emptyState({ iconName: 'award', title: 'Nothing to show yet', text: 'Your overview appears once you are enrolled in courses.' }),
          { subtitle: graded.length ? 'Based on ' + plural(graded.length, 'graded course') : null }),
        panel('Latest results', graded.length ? h('div', { class: 'rows' }, graded.slice(0, 5).map((g) => h('a', { class: 'row', href: '#/courses/' + g.courseId },
          h('span', { class: 'grow' }, h('span', { class: 't' }, g.course), h('span', { class: 's' }, 'Final mark ' + mark(g.finalMark) + '%')), stamp(g.letterGrade))))
          : emptyState({ iconName: 'award', title: 'No results yet', text: 'Marks appear here when your lecturers enter them.' }),
          { action: graded.length ? h('a', { class: 'btn ghost small', href: '#/grades' }, 'All grades') : null })),
      h('section', { 'aria-labelledby': 'my-courses' }, h('h2', { id: 'my-courses', style: 'font-size:var(--fs-lg);margin-bottom:var(--s3)' }, 'My courses'),
        cards.length ? h('div', { class: 'grid-3' }, cards) : emptyState({ iconName: 'book', title: 'Not enrolled yet', text: 'You are not enrolled in any courses. Contact your administrator if this looks wrong.' }))),
  };
}
