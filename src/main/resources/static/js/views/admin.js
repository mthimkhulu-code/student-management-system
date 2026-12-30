// Management pages: list pages, forms and detail pages for the people and academic records.
import { h, icon, toast, plural, mark, fmtDate, reload } from '../dom.js';
import { api, load } from '../api.js';
import { panel, emptyState, dataTable, simpleTable, stamp, statusPill, avatar, openForm, confirmDialog, showCredentials, manageCourses, openDialog } from '../ui.js';
import { byId, groupCount, details, fullName, personCell, selectField, courseCard, titled } from './kit.js';
import { openMarks } from './marks.js';
import { enrolStudents } from './enrol.js';

const STATUSES = ['ACTIVE', 'SUSPENDED', 'GRADUATED', 'WITHDRAWN'].map((s) => ({ value: s, label: s.charAt(0) + s.slice(1).toLowerCase() }));
const addButton = (label, onClick) => h('button', { type: 'button', class: 'btn', onclick: onClick }, icon('plus', 16), label);

function remove({ title, message, path, done, confirmLabel = 'Delete', toastText }) {
  confirmDialog({ title, message, confirmLabel, danger: true,
    onConfirm: async () => { await api(path, { method: 'DELETE' }); toast(toastText || 'Deleted.', 'success'); (done || reload)(); } });
}

async function resetPassword(kind, id, name) {
  confirmDialog({
    title: 'Reset password for ' + name + '?', confirmLabel: 'Reset password', danger: true,
    message: 'Their current password stops working at once and a new temporary password is created. You will see it one time.',
    onConfirm: async () => { const creds = await api('/' + kind + '/' + id + '/reset-password', { method: 'POST' }); showCredentials(name, creds); },
  });
}

/* ================= students ================= */

function studentFields(programmes, editing) {
  const fields = [
    { name: 'firstName', label: 'First name', required: true, maxlength: 80, half: true },
    { name: 'lastName', label: 'Last name', required: true, maxlength: 80, half: true },
  ];
  if (editing) {
    fields.push(
      { name: 'studentNumber', label: 'Student number', required: true, maxlength: 30, hint: 'This is also their username.' },
      { name: 'email', label: 'Email', type: 'email', required: true, maxlength: 150 },
    );
  }
  fields.push(
    selectField('programId', 'Programme', programmes, 'programId', 'programName'),
    { name: 'yearLevel', label: 'Year of study', type: 'number', min: 1, max: 10, required: true, half: true },
    { name: 'status', label: 'Status', type: 'select', required: true, half: true, options: STATUSES },
    { name: 'phone', label: 'Phone', maxlength: 30, half: true },
    { name: 'gender', label: 'Gender', maxlength: 30, half: true },
    { name: 'dateOfBirth', label: 'Date of birth', type: 'date' },
    { name: 'address', label: 'Address', maxlength: 250 },
  );
  return fields;
}

export async function studentForm({ student, programmes }) {
  const list = programmes || await load.programmes();
  if (!list.length) { toast('Add a programme first. Every student belongs to one.', 'error'); return; }
  openForm({
    title: student ? 'Edit ' + fullName(student) : 'Add a student',
    description: student ? null : 'A student number and matching @gmail.com address are generated automatically. A temporary password is created when you save.',
    submitLabel: student ? 'Save changes' : 'Add student', wide: true, fields: studentFields(list, !!student),
    values: student || { status: 'ACTIVE', yearLevel: 1 },
    async onSubmit(v) {
      if (student) { await api('/students/' + student.studentId, { method: 'PUT', body: v }); toast('Changes saved.', 'success'); reload(); return; }
      const created = await api('/students', { method: 'POST', body: v });
      reload();
      showCredentials(fullName(created), { username: created.username, temporaryPassword: created.temporaryPassword });
    },
  });
}

const studentActions = (s, programmes) => [
  { label: 'View', icon: 'eye', onClick: () => { location.hash = '#/students/' + s.studentId; } },
  { label: 'Edit', icon: 'edit', onClick: () => studentForm({ student: s, programmes }) },
  { label: 'Reset password', icon: 'key', onClick: () => resetPassword('students', s.studentId, fullName(s)) },
  { divider: true },
  { label: 'Delete', icon: 'trash', danger: true, onClick: () => remove({ title: 'Delete ' + fullName(s) + '?', message: 'This removes the student, their enrolments and marks, and their sign-in. It cannot be undone.', path: '/students/' + s.studentId, toastText: 'Student deleted.', done: () => { if (location.hash.startsWith('#/students/')) location.hash = '#/students'; reload(); } }) },
];

export async function studentsList({ me }) {
  if (me.role === 'LECTURER') return lecturerStudents(me);
  const [students, programmes, enrolments] = await Promise.all([load.students(), load.programmes(), load.enrolments()]);
  const counts = groupCount(enrolments, 'studentId');
  return {
    title: 'Students', subtitle: 'Everyone enrolled at the institution.', crumbs: [{ label: 'Students' }],
    actions: addButton('Add student', () => studentForm({ programmes })),
    content: dataTable({
      id: 'students', rows: students, pageSize: 10, caption: 'Students', defaultSort: 'name',
      searchText: (s) => fullName(s) + ' ' + s.studentNumber + ' ' + s.email, searchPlaceholder: 'Search name, number or email',
      rowHref: (s) => '#/students/' + s.studentId, rowLabel: fullName,
      filters: [
        { key: 'status', label: 'All statuses', options: STATUSES, test: (s, v) => s.status === v },
        { key: 'programme', label: 'All programmes', options: programmes.map((p) => ({ value: p.programId, label: p.programName })), test: (s, v) => String(s.programId) === String(v) },
        { key: 'year', label: 'All years', options: [1, 2, 3, 4, 5].map((y) => ({ value: y, label: 'Year ' + y })), test: (s, v) => String(s.yearLevel) === String(v) },
      ],
      columns: [
        { key: 'name', label: 'Student', primary: true, sortValue: (s) => s.lastName + ' ' + s.firstName, render: (s) => personCell(fullName(s), s.email) },
        { key: 'studentNumber', label: 'Number', sortValue: (s) => s.studentNumber, render: (s) => s.studentNumber },
        { key: 'program', label: 'Programme', sortValue: (s) => s.program || '', render: (s) => s.program || '–' },
        { key: 'yearLevel', label: 'Year', cls: 'num', sortValue: (s) => s.yearLevel, render: (s) => s.yearLevel },
        { key: 'courses', label: 'Courses', cls: 'num', sortValue: (s) => counts.get(s.studentId) || 0, render: (s) => counts.get(s.studentId) || 0 },
        { key: 'status', label: 'Status', sortValue: (s) => s.status, render: (s) => statusPill(s.status) },
      ],
      actions: (s) => studentActions(s, programmes),
      empty: { iconName: 'users', title: 'No students yet', text: 'Add the first student to get started.', action: { label: 'Add student', icon: 'plus', onClick: () => studentForm({ programmes }) } },
    }),
  };
}

async function lecturerStudents(me) {
  const [students, enrolments] = await Promise.all([load.students(), load.enrolments()]);
  const codes = new Map();
  for (const e of enrolments) codes.set(e.studentId, [...(codes.get(e.studentId) || []), e.courseCode]);
  return {
    title: 'My students', subtitle: 'Students enrolled in the courses you teach.', crumbs: [{ label: 'My students' }],
    actions: h('button', { type: 'button', class: 'btn', onclick: () => enrolStudents({ me }) }, icon('plus', 16), 'Enrol students'),
    content: dataTable({
      id: 'lecturer-students', rows: students, pageSize: 10, caption: 'My students', defaultSort: 'name',
      searchText: (s) => fullName(s) + ' ' + s.studentNumber, searchPlaceholder: 'Search name or number', rowHref: (s) => '#/students/' + s.studentId,
      columns: [
        { key: 'name', label: 'Student', primary: true, sortValue: (s) => s.lastName + ' ' + s.firstName, render: (s) => personCell(fullName(s), s.studentNumber) },
        { key: 'program', label: 'Programme', sortValue: (s) => s.program || '', render: (s) => s.program || '–' },
        { key: 'yearLevel', label: 'Year', cls: 'num', sortValue: (s) => s.yearLevel, render: (s) => s.yearLevel },
        { key: 'courses', label: 'In my courses', render: (s) => (codes.get(s.studentId) || []).join(', ') || '–' },
      ],
      empty: { iconName: 'users', title: 'No students yet', text: 'Students appear here once they are enrolled in a course you teach.' },
    }),
  };
}

/* ================= admissions ================= */

export async function applicationsList() {
  const applications = await api('/applications');
  const pending = applications.filter((application) => application.status === 'PENDING').length;

  const review = (application) => openDialog(
    h('div', { class: 'stack' },
      h('div', {}, h('span', { class: 'eyebrow' }, 'Application ' + application.referenceNumber),
        h('h2', {}, fullName(application)),
        h('p', {}, application.email + (application.phone ? ' · ' + application.phone : ''))),
      h('dl', { class: 'details-grid' },
        h('dt', {}, 'Programme'), h('dd', {}, application.program || '–'),
        h('dt', {}, 'Intended year'), h('dd', {}, application.intendedYearLevel || '–'),
        h('dt', {}, 'Date of birth'), h('dd', {}, application.dateOfBirth || '–'),
        h('dt', {}, 'Gender'), h('dd', {}, application.gender || '–'),
        h('dt', {}, 'Address'), h('dd', {}, application.address || '–'),
        h('dt', {}, 'Submitted'), h('dd', {}, fmtDate(application.submittedAt)),
        h('dt', {}, 'Status'), h('dd', {}, statusPill(application.status))),
      h('section', {}, h('h3', {}, 'Personal statement'),
        h('p', {}, application.personalStatement || 'No personal statement supplied.')),
      h('section', {}, h('h3', {}, 'Matric subject results'),
        application.matricResults && application.matricResults.length
          ? h('div', { class: 'table-scroll' }, h('table', { class: 'dt' },
              h('thead', {}, h('tr', {}, h('th', {}, 'Subject'), h('th', { class: 'num' }, 'Mark'))),
              h('tbody', {}, application.matricResults.map((result) =>
                h('tr', {}, h('td', {}, result.subjectName), h('td', { class: 'num' }, result.mark + '%'))))))
          : h('p', {}, 'No matric results were supplied.')),
      application.rejectionReason ? h('section', {}, h('h3', {}, 'Rejection reason'), h('p', {}, application.rejectionReason)) : null
    ),
    { title: 'Review application', label: 'Application details' }
  );

  const admit = (application) => confirmDialog({
    title: 'Admit ' + fullName(application) + '?',
    confirmLabel: 'Admit applicant',
    message: 'A student account will be created and the username and temporary password will be emailed to ' + application.email + '.',
    onConfirm: async () => {
      const result = await api('/applications/' + application.applicationId + '/admit', { method: 'POST' });
      toast('Applicant admitted. Login details were sent to ' + application.email + '.', 'success');
      if (result.temporaryPassword) showCredentials(fullName(application), {
        username: result.username,
        temporaryPassword: result.temporaryPassword,
      });
      reload();
    },
  });

  const reject = (application) => openForm({
    title: 'Reject application ' + application.referenceNumber,
    description: 'The applicant will be emailed this reason.',
    submitLabel: 'Reject application',
    fields: [{ name: 'reason', label: 'Reason for rejection', type: 'textarea', required: true, maxlength: 1000 }],
    async onSubmit(values) {
      await api('/applications/' + application.applicationId + '/reject', { method: 'POST', body: values });
      toast('Application rejected and applicant notified.', 'success');
      reload();
    },
  });

  return {
    title: 'Applications',
    subtitle: pending + ' pending · ' + applications.length + ' total applications',
    crumbs: [{ label: 'Admissions' }, { label: 'Applications' }],
    content: dataTable({
      id: 'applications',
      rows: applications,
      pageSize: 12,
      caption: 'Student applications',
      defaultSort: 'submitted',
      searchText: (application) => [
        application.referenceNumber, fullName(application), application.email,
        application.program, application.status,
      ].filter(Boolean).join(' '),
      searchPlaceholder: 'Search applicant, reference or programme',
      rowLabel: (application) => fullName(application) + ' · ' + application.referenceNumber,
      filters: [{
        key: 'status',
        label: 'All statuses',
        options: ['PENDING', 'ADMITTED', 'REJECTED'].map((value) => ({
          value, label: value.charAt(0) + value.slice(1).toLowerCase(),
        })),
        test: (application, value) => application.status === value,
      }],
      columns: [
        { key: 'reference', label: 'Reference', primary: true, sortValue: (application) => application.referenceNumber, render: (application) => h('span', { class: 'cell-person' }, h('span', {}, application.referenceNumber, h('small', {}, fullName(application)))) },
        { key: 'programme', label: 'Programme', sortValue: (application) => application.program || '', render: (application) => application.program || '–' },
        { key: 'email', label: 'Email', sortValue: (application) => application.email, render: (application) => application.email },
        { key: 'submitted', label: 'Submitted', sortValue: (application) => application.submittedAt, render: (application) => fmtDate(application.submittedAt) },
        { key: 'status', label: 'Status', sortValue: (application) => application.status, render: (application) => statusPill(application.status) },
      ],
      actions: (application) => [
        { label: 'Review', icon: 'eye', onClick: () => review(application) },
        ...(application.status === 'PENDING' ? [
          { label: 'Admit', icon: 'check', onClick: () => admit(application) },
          { label: 'Reject', icon: 'x', danger: true, onClick: () => reject(application) },
        ] : []),
      ],
      empty: { iconName: 'clipboard', title: 'No applications yet', text: 'Submitted applications will appear here.' },
    }),
  };
}

export async function studentDetail({ me, id }) {
  const admin = me.role === 'ADMIN';
  const [student, enrolments, grades, programmes, courses] = await Promise.all([
    load.student(id), admin ? api('/enrollments/student/' + id) : load.enrolments(), load.grades(), admin ? load.programmes() : [], admin ? load.courses() : [],
  ]);
  const gradeByEnrol = byId(grades, 'enrollmentId');
  const rows = enrolments.filter((e) => String(e.studentId) === String(student.studentId)).map((e) => ({ ...e, grade: gradeByEnrol.get(e.enrollmentId) }));
  const taken = new Set(rows.map((r) => r.courseId));

  const enrol = () => {
    const free = courses.filter((c) => !taken.has(c.courseId));
    if (!free.length) { toast(courses.length ? 'This student is already in every course.' : 'There are no courses to enrol in yet.', 'info'); return; }
    openForm({ title: 'Enrol ' + fullName(student), submitLabel: 'Enrol student', fields: [selectField('courseId', 'Course', free, 'courseId', (c) => c.courseCode + ' · ' + c.courseName)],
      async onSubmit(v) { await api('/enrollments', { method: 'POST', body: { studentId: student.studentId, courseId: v.courseId } }); toast('Student enrolled.', 'success'); reload(); } });
  };

  const actions = admin ? [
    h('button', { type: 'button', class: 'btn secondary', onclick: () => studentForm({ student, programmes }) }, icon('edit', 16), 'Edit'),
    h('button', { type: 'button', class: 'btn secondary', onclick: () => resetPassword('students', student.studentId, fullName(student)) }, icon('key', 16), 'Reset password'),
    h('button', { type: 'button', class: 'btn', onclick: enrol }, icon('plus', 16), 'Enrol in course'),
  ] : null;

  const table = simpleTable([
    { key: 'course', label: 'Course', primary: true, render: (r) => h('span', { class: 'cell-person' }, h('span', {}, r.courseCode, h('small', {}, r.course))) },
    { key: 'date', label: 'Enrolled', render: (r) => fmtDate(r.enrollmentDate) },
    { key: 'final', label: 'Final mark', cls: 'num', render: (r) => (r.grade && r.grade.finalMark != null ? mark(r.grade.finalMark) + '%' : h('span', { class: 'muted' }, '–')) },
    { key: 'grade', label: 'Grade', render: (r) => stamp(r.grade && r.grade.letterGrade) },
    { key: 'a', label: '', cls: 'end', render: (r) => h('button', { type: 'button', class: 'btn ghost small', onclick: () => openMarks({ enrolment: r }) }, r.grade ? 'Edit marks' : 'Enter marks') },
  ], rows, { iconName: 'book', title: 'No enrolments', text: 'This student is not enrolled in any course yet.' });

  return {
    title: fullName(student), crumbs: [{ label: me.role === 'ADMIN' ? 'Students' : 'My students', href: '#/students' }, { label: fullName(student) }],
    subtitle: student.studentNumber + (student.program ? ' · ' + student.program : ''), actions,
    content: h('div', { class: 'stack' },
      h('div', { class: 'grid-2' },
        panel('Details', details([['Student number', student.studentNumber], ['Programme', student.program], ['Year of study', student.yearLevel], ['Status', statusPill(student.status)],
          ['Email', student.email], ['Phone', student.phone], ['Date of birth', student.dateOfBirth ? fmtDate(student.dateOfBirth) : null], ['Gender', student.gender], ['Address', student.address]]),
        { subtitle: admin ? null : 'Contact details are visible to administrators only.' }),
        panel('Summary', details([['Courses', rows.length], ['Final grades ready', rows.filter((r) => r.grade && r.grade.finalMark != null).length],
          ['Average mark', rows.some((r) => r.grade && r.grade.finalMark != null) ? mark(rows.filter((r) => r.grade && r.grade.finalMark != null).reduce((s, r) => s + r.grade.finalMark, 0) / rows.filter((r) => r.grade && r.grade.finalMark != null).length) + '%' : null]]))),
      titled('Courses and marks', table, admin ? null : 'Only the courses you teach are shown.')),
  };
}

/* ================= lecturers ================= */

export function lecturerForm({ lecturer, departments }) {
  if (!departments.length) { toast('Add a department first. Every lecturer belongs to one.', 'error'); return; }
  openForm({
    title: lecturer ? 'Edit ' + fullName(lecturer) : 'Add a lecturer',
    description: lecturer ? null : 'Their email address is their username. A temporary password is created when you save.',
    submitLabel: lecturer ? 'Save changes' : 'Add lecturer',
    fields: [
      { name: 'firstName', label: 'First name', required: true, maxlength: 80, half: true },
      { name: 'lastName', label: 'Last name', required: true, maxlength: 80, half: true },
      { name: 'email', label: 'Email', type: 'email', required: true, maxlength: 100 },
      selectField('departmentId', 'Department', departments, 'departmentId', 'departmentName'),
    ],
    values: lecturer || {},
    async onSubmit(v) {
      if (lecturer) { await api('/lecturers/' + lecturer.lecturerId, { method: 'PUT', body: v }); toast('Changes saved.', 'success'); reload(); return; }
      const created = await api('/lecturers', { method: 'POST', body: v });
      reload();
      showCredentials(fullName(created), { username: created.username, temporaryPassword: created.temporaryPassword });
    },
  });
}

function assignCourses(l, courses) {
  manageCourses({
    title: 'Courses taught by ' + fullName(l), description: 'Tick the courses this lecturer teaches. They can enter marks for these courses only.', courses,
    load: () => api('/lecturers/' + l.lecturerId + '/courses'),
    add: (cid) => api('/lecturers/' + l.lecturerId + '/courses/' + cid, { method: 'POST' }),
    remove: (cid) => api('/lecturers/' + l.lecturerId + '/courses/' + cid, { method: 'DELETE' }),
    done: reload,
  });
}

const lecturerActions = (l, departments, courses) => [
  { label: 'View', icon: 'eye', onClick: () => { location.hash = '#/lecturers/' + l.lecturerId; } },
  { label: 'Edit', icon: 'edit', onClick: () => lecturerForm({ lecturer: l, departments }) },
  { label: 'Manage courses', icon: 'book', onClick: () => assignCourses(l, courses) },
  { label: 'Reset password', icon: 'key', onClick: () => resetPassword('lecturers', l.lecturerId, fullName(l)) },
  { divider: true },
  { label: 'Delete', icon: 'trash', danger: true, onClick: () => remove({ title: 'Delete ' + fullName(l) + '?', message: 'This removes the lecturer and their sign-in. Their courses stay, but have no lecturer until you assign one.', path: '/lecturers/' + l.lecturerId, toastText: 'Lecturer deleted.', done: () => { if (location.hash.startsWith('#/lecturers/')) location.hash = '#/lecturers'; reload(); } }) },
];

export async function lecturersList() {
  const [lecturers, departments, courses] = await Promise.all([load.lecturers(), load.departments(), load.courses()]);
  return {
    title: 'Lecturers', subtitle: 'Teaching staff and the courses they are assigned.', crumbs: [{ label: 'Lecturers' }],
    actions: addButton('Add lecturer', () => lecturerForm({ departments })),
    content: dataTable({
      id: 'lecturers', rows: lecturers, pageSize: 10, caption: 'Lecturers', defaultSort: 'name',
      searchText: (l) => fullName(l) + ' ' + l.email, searchPlaceholder: 'Search name or email', rowHref: (l) => '#/lecturers/' + l.lecturerId, rowLabel: fullName,
      filters: [{ key: 'dept', label: 'All departments', options: departments.map((d) => ({ value: d.departmentId, label: d.departmentName })), test: (l, v) => String(l.departmentId) === String(v) }],
      columns: [
        { key: 'name', label: 'Lecturer', primary: true, sortValue: (l) => l.lastName + ' ' + l.firstName, render: (l) => personCell(fullName(l), l.email) },
        { key: 'department', label: 'Department', sortValue: (l) => l.department || '', render: (l) => l.department || '–' },
      ],
      actions: (l) => lecturerActions(l, departments, courses),
      empty: { iconName: 'user', title: 'No lecturers yet', text: 'Add a lecturer, then assign them courses.', action: { label: 'Add lecturer', icon: 'plus', onClick: () => lecturerForm({ departments }) } },
    }),
  };
}

export async function lecturerDetail({ id }) {
  const [lecturer, ids, courses, departments, enrolments] = await Promise.all([api('/lecturers/' + id), api('/lecturers/' + id + '/courses'), load.courses(), load.departments(), load.enrolments()]);
  const mine = courses.filter((c) => ids.includes(c.courseId));
  const per = groupCount(enrolments, 'courseId');
  return {
    title: fullName(lecturer), subtitle: lecturer.email + (lecturer.department ? ' · ' + lecturer.department : ''), crumbs: [{ label: 'Lecturers', href: '#/lecturers' }, { label: fullName(lecturer) }],
    actions: [
      h('button', { type: 'button', class: 'btn secondary', onclick: () => lecturerForm({ lecturer, departments }) }, icon('edit', 16), 'Edit'),
      h('button', { type: 'button', class: 'btn secondary', onclick: () => resetPassword('lecturers', lecturer.lecturerId, fullName(lecturer)) }, icon('key', 16), 'Reset password'),
      h('button', { type: 'button', class: 'btn', onclick: () => assignCourses(lecturer, courses) }, icon('book', 16), 'Manage courses'),
    ],
    content: h('div', { class: 'stack' },
      panel('Details', details([['Email', lecturer.email], ['Username', lecturer.email], ['Department', lecturer.department], ['Courses', mine.length]])),
      h('section', {}, h('h2', { class: 'section-title' }, 'Courses taught'),
        mine.length ? h('div', { class: 'grid-3' }, mine.map((c) => courseCard(c, { left: plural(per.get(c.courseId) || 0, 'student'), right: c.credits + ' credits' })))
          : emptyState({ iconName: 'book', title: 'No courses assigned', text: 'Assign courses so this lecturer can see students and enter marks.', action: { label: 'Manage courses', icon: 'book', onClick: () => assignCourses(lecturer, courses) } }))),
  };
}

/* ================= departments ================= */

function departmentForm(department) {
  openForm({
    title: department ? 'Edit department' : 'Add a department', submitLabel: department ? 'Save changes' : 'Add department',
    fields: [{ name: 'departmentName', label: 'Department name', required: true, maxlength: 100 }], values: department || {},
    async onSubmit(v) { await api('/departments' + (department ? '/' + department.departmentId : ''), { method: department ? 'PUT' : 'POST', body: v }); toast(department ? 'Changes saved.' : 'Department added.', 'success'); reload(); },
  });
}

export async function departmentsList() {
  const [departments, courses, lecturers] = await Promise.all([load.departments(), load.courses(), load.lecturers()]);
  const cc = groupCount(courses, 'departmentId'), lc = groupCount(lecturers, 'departmentId');
  return {
    title: 'Departments', subtitle: 'Courses and lecturers belong to a department.', crumbs: [{ label: 'Departments' }],
    actions: addButton('Add department', () => departmentForm()),
    content: dataTable({
      id: 'departments', rows: departments, pageSize: 10, caption: 'Departments', defaultSort: 'name', searchText: (d) => d.departmentName, searchPlaceholder: 'Search departments', rowLabel: (d) => d.departmentName,
      columns: [
        { key: 'name', label: 'Department', primary: true, sortValue: (d) => d.departmentName, render: (d) => d.departmentName },
        { key: 'courses', label: 'Courses', cls: 'num', sortValue: (d) => cc.get(d.departmentId) || 0, render: (d) => cc.get(d.departmentId) || 0 },
        { key: 'lecturers', label: 'Lecturers', cls: 'num', sortValue: (d) => lc.get(d.departmentId) || 0, render: (d) => lc.get(d.departmentId) || 0 },
      ],
      actions: (d) => [
        { label: 'Edit', icon: 'edit', onClick: () => departmentForm(d) },
        { divider: true },
        { label: 'Delete', icon: 'trash', danger: true, onClick: () => remove({ title: 'Delete ' + d.departmentName + '?', message: 'A department that still has courses or lecturers cannot be deleted.', path: '/departments/' + d.departmentId, toastText: 'Department deleted.' }) },
      ],
      empty: { iconName: 'building', title: 'No departments yet', text: 'Add a department before adding courses or lecturers.', action: { label: 'Add department', icon: 'plus', onClick: () => departmentForm() } },
    }),
  };
}

/* ================= programmes ================= */

function programmeForm(programme) {
  openForm({
    title: programme ? 'Edit programme' : 'Add a programme', submitLabel: programme ? 'Save changes' : 'Add programme',
    fields: [{ name: 'programName', label: 'Programme name', required: true, maxlength: 150 }, { name: 'duration', label: 'Duration in years', type: 'number', min: 1, max: 10, required: true }],
    values: programme || { duration: 3 },
    async onSubmit(v) { await api('/programs' + (programme ? '/' + programme.programId : ''), { method: programme ? 'PUT' : 'POST', body: v }); toast(programme ? 'Changes saved.' : 'Programme added.', 'success'); reload(); },
  });
}

function programmeCourses(p, courses) {
  manageCourses({
    title: 'Courses in ' + p.programName, description: 'Tick the courses that make up this programme.', courses,
    load: () => api('/programs/' + p.programId + '/courses'),
    add: (cid) => api('/programs/' + p.programId + '/courses/' + cid, { method: 'POST' }),
    remove: (cid) => api('/programs/' + p.programId + '/courses/' + cid, { method: 'DELETE' }),
    done: reload,
  });
}

export async function programmesList() {
  const [programmes, students, courses] = await Promise.all([load.programmes(), load.students(), load.courses()]);
  const links = await Promise.all(programmes.map((p) => api('/programs/' + p.programId + '/courses').then((ids) => [p.programId, ids.length])));
  const cc = new Map(links), sc = groupCount(students, 'programId');
  return {
    title: 'Programmes', subtitle: 'Degrees and the courses that make them up.', crumbs: [{ label: 'Programmes' }],
    actions: addButton('Add programme', () => programmeForm()),
    content: dataTable({
      id: 'programmes', rows: programmes, pageSize: 10, caption: 'Programmes', defaultSort: 'name', searchText: (p) => p.programName, searchPlaceholder: 'Search programmes', rowHref: (p) => '#/programmes/' + p.programId, rowLabel: (p) => p.programName,
      columns: [
        { key: 'name', label: 'Programme', primary: true, sortValue: (p) => p.programName, render: (p) => p.programName },
        { key: 'duration', label: 'Duration', cls: 'num', sortValue: (p) => p.duration, render: (p) => plural(p.duration, 'year') },
        { key: 'courses', label: 'Courses', cls: 'num', sortValue: (p) => cc.get(p.programId) || 0, render: (p) => cc.get(p.programId) || 0 },
        { key: 'students', label: 'Students', cls: 'num', sortValue: (p) => sc.get(p.programId) || 0, render: (p) => sc.get(p.programId) || 0 },
      ],
      actions: (p) => [
        { label: 'View', icon: 'eye', onClick: () => { location.hash = '#/programmes/' + p.programId; } },
        { label: 'Edit', icon: 'edit', onClick: () => programmeForm(p) },
        { label: 'Manage courses', icon: 'book', onClick: () => programmeCourses(p, courses) },
        { divider: true },
        { label: 'Delete', icon: 'trash', danger: true, onClick: () => remove({ title: 'Delete ' + p.programName + '?', message: 'A programme that still has students cannot be deleted.', path: '/programs/' + p.programId, toastText: 'Programme deleted.' }) },
      ],
      empty: { iconName: 'layers', title: 'No programmes yet', text: 'Add a programme before adding students.', action: { label: 'Add programme', icon: 'plus', onClick: () => programmeForm() } },
    }),
  };
}

export async function programmeDetail({ id }) {
  const [programme, ids, courses, students] = await Promise.all([api('/programs/' + id), api('/programs/' + id + '/courses'), load.courses(), load.students()]);
  const mine = courses.filter((c) => ids.includes(c.courseId));
  const enrolled = students.filter((s) => String(s.programId) === String(programme.programId));
  return {
    title: programme.programName, subtitle: plural(programme.duration, 'year') + ' · ' + plural(enrolled.length, 'student'), crumbs: [{ label: 'Programmes', href: '#/programmes' }, { label: programme.programName }],
    actions: [
      h('button', { type: 'button', class: 'btn secondary', onclick: () => programmeForm(programme) }, icon('edit', 16), 'Edit'),
      h('button', { type: 'button', class: 'btn', onclick: () => programmeCourses(programme, courses) }, icon('book', 16), 'Manage courses'),
    ],
    content: h('div', { class: 'grid-2' },
      titled('Courses in this programme', simpleTable([
        { key: 'c', label: 'Course', primary: true, render: (c) => h('span', { class: 'cell-person' }, h('span', {}, c.courseCode, h('small', {}, c.courseName))) },
        { key: 'cr', label: 'Credits', cls: 'num', render: (c) => c.credits },
      ].map((col) => col), mine, { iconName: 'book', title: 'No courses yet', text: 'Add the courses that make up this programme.' })),
      titled('Students', simpleTable([
        { key: 's', label: 'Student', primary: true, render: (s) => personCell(fullName(s), s.studentNumber) },
        { key: 'y', label: 'Year', cls: 'num', render: (s) => s.yearLevel },
      ], enrolled, { iconName: 'users', title: 'No students', text: 'No students are in this programme yet.' }))),
  };
}

/* ================= courses ================= */

export async function courseForm({ course, departments }) {
  const list = departments || await load.departments();
  if (!list.length) { toast('Add a department first. Every course belongs to one.', 'error'); return; }
  openForm({
    title: course ? 'Edit ' + course.courseCode : 'Add a course', submitLabel: course ? 'Save changes' : 'Add course', wide: true,
    fields: [
      { name: 'courseCode', label: 'Course code', required: true, maxlength: 20, half: true },
      selectField('departmentId', 'Department', list, 'departmentId', 'departmentName', { half: true }),
      { name: 'courseName', label: 'Course name', required: true, maxlength: 150 },
      { name: 'description', label: 'Description', type: 'textarea', maxlength: 1000 },
      { name: 'credits', label: 'Credits', type: 'number', min: 1, max: 200, required: true, half: true },
      { name: 'semester', label: 'Semester', type: 'select', numeric: true, required: true, half: true, options: [{ value: 1, label: 'Semester 1' }, { value: 2, label: 'Semester 2' }] },
    ],
    values: course || { credits: 12 },
    async onSubmit(v) { await api('/courses' + (course ? '/' + course.courseId : ''), { method: course ? 'PUT' : 'POST', body: v }); toast(course ? 'Changes saved.' : 'Course added.', 'success'); reload(); },
  });
}

export async function coursesList() {
  const [courses, departments, enrolments] = await Promise.all([load.courses(), load.departments(), load.enrolments()]);
  const per = groupCount(enrolments, 'courseId');
  return {
    title: 'Courses', subtitle: 'Open a course to see its students and marks.', crumbs: [{ label: 'Courses' }],
    actions: addButton('Add course', () => courseForm({ departments })),
    content: dataTable({
      id: 'courses', rows: courses, pageSize: 10, caption: 'Courses', defaultSort: 'code', searchText: (c) => c.courseCode + ' ' + c.courseName, searchPlaceholder: 'Search code or name',
      rowHref: (c) => '#/courses/' + c.courseId, rowLabel: (c) => c.courseCode,
      filters: [
        { key: 'dept', label: 'All departments', options: departments.map((d) => ({ value: d.departmentId, label: d.departmentName })), test: (c, v) => String(c.departmentId) === String(v) },
        { key: 'sem', label: 'Both semesters', options: [{ value: 1, label: 'Semester 1' }, { value: 2, label: 'Semester 2' }], test: (c, v) => String(c.semester) === String(v) },
      ],
      columns: [
        { key: 'code', label: 'Course', primary: true, sortValue: (c) => c.courseCode, render: (c) => h('span', { class: 'cell-person' }, h('span', {}, c.courseCode, h('small', {}, c.courseName))) },
        { key: 'department', label: 'Department', sortValue: (c) => c.department || '', render: (c) => c.department || '–' },
        { key: 'credits', label: 'Credits', cls: 'num', sortValue: (c) => c.credits, render: (c) => c.credits },
        { key: 'semester', label: 'Semester', cls: 'num', sortValue: (c) => c.semester, render: (c) => c.semester },
        { key: 'students', label: 'Students', cls: 'num', sortValue: (c) => per.get(c.courseId) || 0, render: (c) => per.get(c.courseId) || 0 },
      ],
      actions: (c) => [
        { label: 'Open', icon: 'eye', onClick: () => { location.hash = '#/courses/' + c.courseId; } },
        { label: 'Edit', icon: 'edit', onClick: () => courseForm({ course: c, departments }) },
        { divider: true },
        { label: 'Delete', icon: 'trash', danger: true, onClick: () => remove({ title: 'Delete ' + c.courseCode + '?', message: 'A course that still has enrolments cannot be deleted. Remove its students first.', path: '/courses/' + c.courseId, toastText: 'Course deleted.' }) },
      ],
      empty: { iconName: 'book', title: 'No courses yet', text: 'Add the first course.', action: { label: 'Add course', icon: 'plus', onClick: () => courseForm({ departments }) } },
    }),
  };
}

/* ================= enrolments ================= */

export async function enrolmentsList() {
  const [enrolments, students, courses] = await Promise.all([load.enrolments(), load.students(), load.courses()]);
  const enrol = () => {
    if (!students.length || !courses.length) { toast('You need at least one student and one course first.', 'error'); return; }
    openForm({ title: 'Enrol a student', submitLabel: 'Enrol student',
      fields: [selectField('studentId', 'Student', students, 'studentId', (s) => fullName(s) + ' (' + s.studentNumber + ')'), selectField('courseId', 'Course', courses, 'courseId', (c) => c.courseCode + ' · ' + c.courseName)],
      async onSubmit(v) { await api('/enrollments', { method: 'POST', body: v }); toast('Student enrolled.', 'success'); reload(); } });
  };
  return {
    title: 'Enrolments', subtitle: 'Which students take which courses.', crumbs: [{ label: 'Enrolments' }], actions: addButton('Enrol student', enrol),
    content: dataTable({
      id: 'enrolments', rows: enrolments, pageSize: 12, caption: 'Enrolments', defaultSort: 'date', searchText: (e) => e.student + ' ' + e.studentNumber + ' ' + e.courseCode + ' ' + e.course, searchPlaceholder: 'Search student or course',
      rowLabel: (e) => e.student + ' in ' + e.courseCode,
      filters: [{ key: 'course', label: 'All courses', options: courses.map((c) => ({ value: c.courseId, label: c.courseCode })), test: (e, v) => String(e.courseId) === String(v) }],
      columns: [
        { key: 'student', label: 'Student', primary: true, sortValue: (e) => e.student, render: (e) => personCell(e.student, e.studentNumber) },
        { key: 'course', label: 'Course', sortValue: (e) => e.courseCode, render: (e) => h('a', { href: '#/courses/' + e.courseId }, e.courseCode + ' · ' + e.course) },
        { key: 'date', label: 'Enrolled', sortValue: (e) => e.enrollmentDate, render: (e) => fmtDate(e.enrollmentDate) },
        { key: 'status', label: 'Status', sortValue: (e) => e.status, render: (e) => h('span', { class: 'pill' }, e.status.charAt(0) + e.status.slice(1).toLowerCase()) },
      ],
      actions: (e) => [{ label: 'Remove enrolment', icon: 'trash', danger: true, onClick: () => remove({ title: 'Remove ' + e.student + ' from ' + e.courseCode + '?', message: 'Any marks for this enrolment are deleted too.', confirmLabel: 'Remove', path: '/enrollments/' + e.enrollmentId, toastText: 'Enrolment removed.' }) }],
      empty: { iconName: 'clipboard', title: 'No enrolments yet', text: 'Enrol a student in a course to get started.', action: { label: 'Enrol student', icon: 'plus', onClick: enrol } },
    }),
  };
}

/* ================= marks (administrators and lecturers) ================= */

export async function marksList({ me }) {
  const admin = me.role === 'ADMIN';
  const [enrolments, grades, courses] = await Promise.all([
    load.enrolments(), load.grades(), admin ? load.courses() : load.myCourses(),
  ]);
  const gradeByEnrol = byId(grades, 'enrollmentId');
  const rows = enrolments.map((e) => ({ ...e, grade: gradeByEnrol.get(e.enrollmentId) }));
  const hasFinal = (r) => !!(r.grade && r.grade.finalMark !== null && r.grade.finalMark !== undefined);
  return {
    title: admin ? 'Grades' : 'Marks',
    subtitle: 'Final grades are calculated from the assessment weights configured for each course.',
    crumbs: [{ label: admin ? 'Grades' : 'Marks' }],
    content: dataTable({
      id: 'marks', rows, pageSize: 12, caption: 'Course results', defaultSort: 'student',
      searchText: (r) => r.student + ' ' + r.studentNumber + ' ' + r.courseCode,
      searchPlaceholder: 'Search student or course', rowLabel: (r) => r.student + ' in ' + r.courseCode,
      filters: [
        { key: 'course', label: 'All courses', options: courses.map((c) => ({ value: c.courseId, label: c.courseCode })), test: (r, v) => String(r.courseId) === String(v) },
        { key: 'state', label: 'Final grade status', options: [{ value: 'todo', label: 'In progress' }, { value: 'done', label: 'Final grade ready' }], test: (r, v) => (v === 'done' ? hasFinal(r) : !hasFinal(r)) },
      ],
      columns: [
        { key: 'student', label: 'Student', sortValue: (r) => r.student, render: (r) => personCell(r.student, r.studentNumber), primary: true },
        { key: 'course', label: 'Course', sortValue: (r) => r.courseCode, render: (r) => h('a', { href: '#/courses/' + r.courseId }, r.courseCode) },
        { key: 'final', label: 'Final mark', cls: 'num', sortValue: (r) => hasFinal(r) ? r.grade.finalMark : -1, render: (r) => hasFinal(r) ? mark(r.grade.finalMark) + '%' : h('span', { class: 'muted' }, 'In progress') },
        { key: 'grade', label: 'Grade', sortValue: (r) => (r.grade ? r.grade.letterGrade || 'Z' : 'Z'), render: (r) => stamp(r.grade && r.grade.letterGrade) },
      ],
      actions: (r) => [
        { label: 'Manage assessment marks', icon: 'edit', onClick: () => openMarks({ enrolment: r }) },
        { label: 'Open course assessments', icon: 'clipboard', onClick: () => { location.hash = '#/courses/' + r.courseId + '/assessments'; } },
      ],
      empty: { iconName: 'award', title: 'No course results yet', text: admin ? 'Results appear once students are enrolled and assessments are marked.' : 'Results appear once assessments are marked in courses you teach.' },
    }),
  };
}
