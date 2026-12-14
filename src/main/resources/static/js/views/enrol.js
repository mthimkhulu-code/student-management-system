// Enrol one or more students into a course. Lecturers add students to the courses
// they teach, by student number or from their other classes.
import { h, icon, toast, plural, reload } from '../dom.js';
import { api, load } from '../api.js';
import { openDialog, setBusy } from '../ui.js';
import { fullName } from './kit.js';

const splitNumbers = (text) => [...new Set(text.split(/[\s,;]+/).filter(Boolean))];

export async function enrolStudents({ me, course }) {
  const admin = me.role === 'ADMIN';
  let students, enrolments, courses;
  try {
    [students, enrolments, courses] = await Promise.all([load.students(), load.enrolments(), course ? [course] : load.myCourses()]);
  } catch (e) { toast(e.message, 'error'); return; }
  if (!courses.length) { toast('No courses are assigned to you yet.', 'info'); return; }

  let target = courses[0];
  const taken = () => new Set(enrolments.filter((e) => e.courseId === target.courseId).map((e) => e.studentId));
  const ticked = new Set();

  const numbers = h('textarea', { id: 'enrol-numbers', rows: '3', spellcheck: 'false', autocomplete: 'off', 'aria-describedby': 'enrol-hint' });
  const filter = h('input', { type: 'search', class: 'picker-filter', placeholder: 'Filter by name or number', 'aria-label': 'Filter students', autocomplete: 'off' });
  const list = h('ul', { class: 'picker-list' });
  const picker = h('fieldset', { class: 'picker' }, h('legend', {}, admin ? 'Or choose from all students' : 'Or choose from your other courses'), filter, list);
  const report = h('div', { class: 'enrol-report', role: 'status' });
  const cancel = h('button', { type: 'button', class: 'btn secondary' }, 'Cancel');
  const submit = h('button', { type: 'submit', class: 'btn' }, 'Enrol students');

  const paintList = () => {
    const inCourse = taken();
    const free = students.filter((s) => !inCourse.has(s.studentId)).sort((a, b) => a.lastName.localeCompare(b.lastName));
    picker.hidden = !free.length;
    const q = filter.value.trim().toLowerCase();
    const shown = free.filter((s) => (fullName(s) + ' ' + s.studentNumber).toLowerCase().includes(q));
    list.replaceChildren(...(shown.length ? shown.map((s) => {
      const box = h('input', { type: 'checkbox', checked: ticked.has(s.studentId), onchange: (e) => { if (e.target.checked) ticked.add(s.studentId); else ticked.delete(s.studentId); } });
      return h('li', {}, h('label', {}, box, h('span', {}, fullName(s)), h('span', { class: 'num' }, s.studentNumber)));
    }) : [h('li', { class: 'none' }, 'No matching students.')]));
  };
  filter.addEventListener('input', paintList);

  const courseSelect = course ? null : h('select', { id: 'enrol-course' }, courses.map((c) => h('option', { value: c.courseId }, c.courseCode + ' · ' + c.courseName)));
  if (courseSelect) courseSelect.addEventListener('change', () => {
    target = courses.find((c) => String(c.courseId) === courseSelect.value);
    ticked.clear();
    report.replaceChildren();
    paintList();
  });

  const form = h('form', { class: 'dlg', novalidate: true },
    h('header', {}, h('h2', {}, 'Enrol students'),
      h('p', {}, course ? 'Add students to ' + course.courseCode + ' · ' + course.courseName + '.' : 'Add students to one of your courses.')),
    courseSelect ? h('div', { class: 'field' }, h('label', { for: 'enrol-course' }, 'Course'), courseSelect) : null,
    h('div', { class: 'field' }, h('label', { for: 'enrol-numbers' }, 'Student numbers'), numbers,
      h('span', { class: 'hint', id: 'enrol-hint' }, 'One or more, separated by spaces, commas or new lines.')),
    picker,
    report,
    admin ? null : h('p', { class: 'dlg-note' }, 'Only an administrator can remove a student once they are enrolled.'),
    h('div', { class: 'dlg-actions' }, cancel, submit));
  const dlg = openDialog(form, { label: 'Enrol students' });
  cancel.addEventListener('click', dlg.close);
  paintList();
  numbers.focus();

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const chosen = students.filter((s) => ticked.has(s.studentId));
    const chosenNumbers = new Set(chosen.map((s) => s.studentNumber));
    const requests = [
      ...chosen.map((s) => ({ name: fullName(s) + ' (' + s.studentNumber + ')', body: { studentId: s.studentId } })),
      ...splitNumbers(numbers.value).filter((n) => !chosenNumbers.has(n)).map((n) => ({ name: n, typed: n, body: { studentNumber: n } })),
    ];
    if (!requests.length) {
      report.replaceChildren(h('p', { class: 'alert' }, 'Enter a student number or tick a student.'));
      numbers.focus();
      return;
    }

    setBusy(submit, true);
    cancel.disabled = true;
    const done = [], failed = [];
    for (const r of requests) {
      try {
        done.push(await api('/enrollments', { method: 'POST', body: { ...r.body, courseId: target.courseId } }));
      } catch (e) {
        failed.push({ ...r, message: e.message });
        if (e.status === 0 || e.status === 401) break;
      }
    }
    setBusy(submit, false);
    cancel.disabled = false;

    if (done.length) reload();
    if (!failed.length) {
      toast(plural(done.length, 'student') + ' enrolled in ' + target.courseCode + '.', 'success');
      dlg.close();
      return;
    }
    // Keep the dialog open so the ones that failed can be corrected.
    enrolments = enrolments.concat(done);
    done.forEach((d) => ticked.delete(d.studentId));
    numbers.value = failed.filter((f) => f.typed).map((f) => f.typed).join('\n');
    cancel.textContent = done.length ? 'Done' : 'Cancel';
    report.replaceChildren(h('ul', {},
      done.map((d) => h('li', { class: 'ok' }, icon('check', 16), h('span', {}, d.student + ' (' + d.studentNumber + ') enrolled'))),
      failed.map((f) => h('li', { class: 'bad' }, icon('alert', 16), h('span', {}, f.name + ': ' + f.message)))));
    paintList();
  });
}
