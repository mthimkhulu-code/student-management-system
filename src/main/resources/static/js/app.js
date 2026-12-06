'use strict';

/* Student records: admin, lecturer and student views.
   Everything on screen is built with textContent, never innerHTML, so data
   from the server can't inject markup. */

const TOKEN_KEY = 'sms.token';
const state = { token: readToken(), me: null };

function readToken() {
  try { return sessionStorage.getItem(TOKEN_KEY); } catch (e) { return null; }
}
function saveToken(token) {
  state.token = token;
  try {
    if (token) sessionStorage.setItem(TOKEN_KEY, token); else sessionStorage.removeItem(TOKEN_KEY);
  } catch (e) { /* storage blocked: stay signed in for this page only */ }
}

/* ---------- tiny helpers ---------- */

function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs || {})) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'class') el.className = value;
    else if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else el.setAttribute(key, value === true ? '' : value);
  }
  for (const kid of kids.flat(Infinity)) {
    if (kid === null || kid === undefined || kid === false) continue;
    el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

const $app = document.getElementById('app');
const $toast = document.getElementById('toast');
let toastTimer;
function toast(message) {
  $toast.textContent = message;
  $toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $toast.classList.remove('show'), 3500);
}

const mark = (n) => (n === null || n === undefined ? '–' : String(Math.round(n * 10) / 10));
const date = (d) => d || '–';

class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

async function api(path, { method = 'GET', body } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (state.token) headers.Authorization = 'Bearer ' + state.token;
  let res;
  try {
    res = await fetch('/api' + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch (e) {
    throw new ApiError(0, 'Could not reach the server. Check your connection and try again.');
  }
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch (e) { data = text; }
  if (res.status === 401 && state.token && path !== '/auth/login') {
    saveToken(null);
    state.me = null;
    route();
    toast('Your session ended. Sign in again.');
    throw new ApiError(401, 'Your session ended.');
  }
  if (!res.ok) {
    const message = data && typeof data === 'object' && data.message ? data.message : 'Something went wrong (' + res.status + ').';
    throw new ApiError(res.status, message);
  }
  return data;
}

/* ---------- dialogs ---------- */

function openDialog(content) {
  const dialog = h('dialog', {}, content);
  dialog.addEventListener('close', () => dialog.remove());
  document.body.append(dialog);
  dialog.showModal();
  return dialog;
}

/** fields: [{name,label,type,options,required,maxlength,min,max,hint,half}] */
function openForm({ title, fields, values = {}, submitLabel = 'Save', onSubmit, after }) {
  const error = h('div', { class: 'error-box hidden', role: 'alert' });
  const controls = {};
  const rows = fields.map((f) => {
    const id = 'f-' + f.name;
    let control;
    if (f.type === 'select') {
      control = h('select', { id, name: f.name, required: f.required },
        h('option', { value: '' }, f.required ? 'Choose…' : 'None'),
        (f.options || []).map((o) => h('option', { value: o.value }, o.label)));
      control.value = values[f.name] == null ? '' : String(values[f.name]);
    } else if (f.type === 'textarea') {
      control = h('textarea', { id, name: f.name, maxlength: f.maxlength }, values[f.name] || '');
    } else {
      control = h('input', {
        id, name: f.name, type: f.type || 'text', required: f.required, maxlength: f.maxlength,
        min: f.min, max: f.max, step: f.step, autocomplete: 'off',
        value: values[f.name] == null ? '' : String(values[f.name]),
      });
    }
    controls[f.name] = control;
    return h('div', { class: 'field' }, h('label', { for: id }, f.label), control, f.hint ? h('span', { class: 'hint' }, f.hint) : null);
  });

  const cancel = h('button', { type: 'button', class: 'btn quiet' }, 'Cancel');
  const submit = h('button', { type: 'submit', class: 'btn' }, submitLabel);
  const form = h('form', { novalidate: false }, h('h2', {}, title), error, layout(fields, rows), after ? after(controls) : null,
    h('div', { class: 'dlg-actions' }, cancel, submit));
  const dialog = openDialog(form);
  cancel.addEventListener('click', () => dialog.close());

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const out = {};
    for (const f of fields) {
      const raw = controls[f.name].value.trim();
      if (raw === '') out[f.name] = null;
      else if (f.type === 'number' || f.numeric) out[f.name] = Number(raw);
      else out[f.name] = raw;
    }
    submit.disabled = true;
    error.classList.add('hidden');
    try {
      await onSubmit(out);
      dialog.close();
    } catch (e) {
      error.textContent = e.message;
      error.classList.remove('hidden');
      submit.disabled = false;
    }
  });
  const first = form.querySelector('input, select, textarea');
  if (first) first.focus();
}

function layout(fields, rows) {
  const out = [];
  for (let i = 0; i < fields.length; i++) {
    if (fields[i].half && fields[i + 1] && fields[i + 1].half) {
      out.push(h('div', { class: 'grid2' }, rows[i], rows[i + 1]));
      i++;
    } else out.push(rows[i]);
  }
  return out;
}

function confirmDialog({ title, message, confirmLabel, danger, onConfirm }) {
  const error = h('div', { class: 'error-box hidden', role: 'alert' });
  const cancel = h('button', { type: 'button', class: 'btn quiet' }, 'Cancel');
  const go = h('button', { type: 'button', class: danger ? 'btn danger' : 'btn' }, confirmLabel);
  const dialog = openDialog(h('div', { class: 'dlg' }, h('h2', {}, title), h('p', {}, message), error,
    h('div', { class: 'dlg-actions' }, cancel, go)));
  cancel.addEventListener('click', () => dialog.close());
  go.addEventListener('click', async () => {
    go.disabled = true;
    try { await onConfirm(); dialog.close(); } catch (e) {
      error.textContent = e.message; error.classList.remove('hidden'); go.disabled = false;
    }
  });
  cancel.focus();
}

function showCredentials(who, creds) {
  const close = h('button', { type: 'button', class: 'btn' }, 'Done');
  const copy = h('button', { type: 'button', class: 'btn quiet' }, 'Copy password');
  const dialog = openDialog(h('div', { class: 'dlg' },
    h('h2', {}, 'Sign-in details for ' + who),
    h('p', {}, 'Give these to the person now. The password is shown once and cannot be looked up later. They must choose a new one at first sign-in.'),
    h('div', { class: 'field' }, h('span', { class: 'hint' }, 'Username'), h('div', { class: 'secret' }, creds.username)),
    h('div', { class: 'field' }, h('span', { class: 'hint' }, 'Temporary password'), h('div', { class: 'secret' }, creds.temporaryPassword)),
    h('div', { class: 'dlg-actions' }, copy, close)));
  close.addEventListener('click', () => dialog.close());
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(creds.temporaryPassword); toast('Password copied.'); }
    catch (e) { toast('Copy is blocked here. Select the password and copy it by hand.'); }
  });
  close.focus();
}

function manageCourses({ title, load, add, remove, courses, done }) {
  load().then((ids) => {
    const current = new Set(ids);
    const boxes = courses.map((c) => {
      const box = h('input', { type: 'checkbox', value: c.courseId, checked: current.has(c.courseId) });
      return { c, box, el: h('label', {}, box, c.courseCode + ' · ' + c.courseName) };
    });
    const error = h('div', { class: 'error-box hidden', role: 'alert' });
    const cancel = h('button', { type: 'button', class: 'btn quiet' }, 'Cancel');
    const save = h('button', { type: 'button', class: 'btn' }, 'Save courses');
    const dialog = openDialog(h('div', { class: 'dlg' }, h('h2', {}, title), error,
      boxes.length ? h('div', { class: 'checks' }, boxes.map((b) => b.el)) : h('p', { class: 'muted' }, 'No courses exist yet. Add courses first.'),
      h('div', { class: 'dlg-actions' }, cancel, save)));
    cancel.addEventListener('click', () => dialog.close());
    save.addEventListener('click', async () => {
      save.disabled = true;
      try {
        for (const { c, box } of boxes) {
          if (box.checked && !current.has(c.courseId)) await add(c.courseId);
          if (!box.checked && current.has(c.courseId)) await remove(c.courseId);
        }
        dialog.close();
        toast('Courses saved.');
        if (done) done();
      } catch (e) {
        error.textContent = e.message; error.classList.remove('hidden'); save.disabled = false;
      }
    });
  }).catch((e) => toast(e.message));
}

/* ---------- table pieces ---------- */

function table(columns, rows, emptyText) {
  if (!rows.length) return h('div', { class: 'table-wrap' }, h('p', { class: 'empty' }, emptyText));
  return h('div', { class: 'table-wrap' }, h('table', {},
    h('thead', {}, h('tr', {}, columns.map((c) => h('th', { class: c.cls, scope: 'col' }, c.label)))),
    h('tbody', {}, rows.map((row) => h('tr', {}, columns.map((c) => {
      const v = c.render(row);
      return h('td', { class: c.cls }, v);
    }))))));
}

function actions(...buttons) { return buttons; }
function btn(label, cls, handler, aria) {
  return h('button', { type: 'button', class: 'btn small ' + cls, onclick: handler, 'aria-label': aria }, label);
}
function stamp(letter) { return letter ? h('span', { class: 'stamp', 'data-g': letter, 'aria-label': 'Grade ' + letter }, letter) : h('span', { class: 'muted' }, 'Not graded'); }
function statusPill(s) {
  const cls = s === 'ACTIVE' ? '' : s === 'GRADUATED' ? '' : s === 'SUSPENDED' ? 'warn' : 'bad';
  return h('span', { class: 'pill ' + cls }, (s || '').toLowerCase());
}

function page(title, subtitle, toolbar, ...content) {
  const main = document.getElementById('main');
  main.replaceChildren(
    h('div', { class: 'page-head' }, h('div', {}, h('h1', {}, title), subtitle ? h('p', {}, subtitle) : null), h('div', { class: 'tools' }, toolbar)),
    ...content);
  document.title = title + ' · Student records';
  main.focus({ preventScroll: true });
}

async function guarded(fn) {
  try { await fn(); } catch (e) {
    if (e.status === 401) return;
    const main = document.getElementById('main');
    main.replaceChildren(h('h1', {}, 'That did not load'), h('div', { class: 'error-box', role: 'alert' }, e.message),
      h('button', { class: 'btn', onclick: route }, 'Try again'));
  }
}

/* ---------- screens ---------- */

function loginScreen(message) {
  const error = h('div', { class: 'error-box' + (message ? '' : ' hidden'), role: 'alert' }, message || '');
  const user = h('input', { id: 'u', name: 'username', autocomplete: 'username', required: true, maxlength: 100 });
  const pass = h('input', { id: 'p', name: 'password', type: 'password', autocomplete: 'current-password', required: true, maxlength: 72 });
  const go = h('button', { class: 'btn', type: 'submit' }, 'Sign in');
  const form = h('form', {},
    error,
    h('div', { class: 'field' }, h('label', { for: 'u' }, 'Username'), user,
      h('span', { class: 'hint' }, 'Students use their student number. Lecturers use their email address.')),
    h('div', { class: 'field' }, h('label', { for: 'p' }, 'Password'), pass), go);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    go.disabled = true; error.classList.add('hidden');
    try {
      const res = await api('/auth/login', { method: 'POST', body: { username: user.value.trim(), password: pass.value } });
      saveToken(res.token);
      state.me = null;
      route();
    } catch (err) {
      error.textContent = err.message; error.classList.remove('hidden'); go.disabled = false; pass.value = ''; pass.focus();
    }
  });
  $app.replaceChildren(h('main', { class: 'gate' }, h('div', { class: 'panel' }, h('h1', {}, 'Student records'), h('p', { class: 'muted' }, 'Sign in to continue.'), form)));
  document.title = 'Sign in · Student records';
  user.focus();
}

function changePasswordScreen(forced) {
  const error = h('div', { class: 'error-box hidden', role: 'alert' });
  const cur = h('input', { id: 'cp', type: 'password', autocomplete: 'current-password', required: true, maxlength: 72 });
  const next = h('input', { id: 'np', type: 'password', autocomplete: 'new-password', required: true, minlength: 10, maxlength: 72 });
  const again = h('input', { id: 'np2', type: 'password', autocomplete: 'new-password', required: true, minlength: 10, maxlength: 72 });
  const go = h('button', { class: 'btn', type: 'submit' }, 'Save new password');
  const form = h('form', {}, error,
    h('div', { class: 'field' }, h('label', { for: 'cp' }, forced ? 'Temporary password' : 'Current password'), cur),
    h('div', { class: 'field' }, h('label', { for: 'np' }, 'New password'), next, h('span', { class: 'hint' }, 'At least 10 characters.')),
    h('div', { class: 'field' }, h('label', { for: 'np2' }, 'Repeat new password'), again), go);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    error.classList.add('hidden');
    if (next.value !== again.value) { error.textContent = 'The two new passwords are different.'; error.classList.remove('hidden'); return; }
    go.disabled = true;
    try {
      const res = await api('/auth/change-password', { method: 'POST', body: { currentPassword: cur.value, newPassword: next.value } });
      saveToken(res.token); state.me = null;
      toast('Password changed.');
      location.hash = '#/';
      route();
    } catch (err) { error.textContent = err.message; error.classList.remove('hidden'); go.disabled = false; }
  });
  const content = h('div', { class: 'panel' }, h('h1', {}, forced ? 'Choose your own password' : 'Change password'),
    h('p', { class: 'muted' }, forced ? 'You signed in with a temporary password. Set a new one to continue.' : 'You will stay signed in on this device.'), form);
  if (forced) {
    form.append(h('button', { type: 'button', class: 'btn quiet', onclick: logout }, 'Sign out'));
    $app.replaceChildren(h('main', { class: 'gate' }, content));
    document.title = 'Choose a password · Student records';
    cur.focus();
  } else {
    page('Change password', null, null, content);
  }
}

function logout() { saveToken(null); state.me = null; location.hash = '#/'; route(); }

/* ---------- navigation ---------- */

const NAV = {
  ADMIN: [['', 'Overview'], ['students', 'Students'], ['lecturers', 'Lecturers'], ['programmes', 'Programmes'], ['courses', 'Courses'], ['departments', 'Departments'], ['enrolments', 'Enrolments'], ['grades', 'Grades'], ['password', 'Password']],
  LECTURER: [['', 'My courses'], ['students', 'My students'], ['grades', 'Marks'], ['password', 'Password']],
  STUDENT: [['', 'My record'], ['password', 'Password']],
};

function shell(me) {
  const current = (location.hash.replace(/^#\/?/, '') || '').split('/')[0];
  const tabs = h('nav', { class: 'tabs', 'aria-label': 'Sections' },
    NAV[me.role].map(([path, label]) => h('a', { href: '#/' + path, 'aria-current': path === current ? 'page' : null }, label)));
  $app.replaceChildren(h('div', { class: 'shell' },
    h('aside', { class: 'rail' },
      h('div', { class: 'brand' }, 'Student records', h('small', {}, me.role.charAt(0) + me.role.slice(1).toLowerCase())),
      tabs,
      h('div', { class: 'who' }, h('div', {}, h('span', { class: 'muted' }, 'Signed in as'), h('strong', {}, me.username)),
        h('button', { class: 'btn quiet small', type: 'button', onclick: logout }, 'Sign out'))),
    h('main', { id: 'main', class: 'main', tabindex: '-1' })));
}

async function route() {
  if (!state.token) return loginScreen();
  if (!state.me) {
    try { state.me = await api('/me'); } catch (e) {
      if (e.status === 401) return;
      return loginScreen(e.message);
    }
  }
  const me = state.me;
  if (me.mustChangePassword) return changePasswordScreen(true);
  const [section, id] = (location.hash.replace(/^#\/?/, '') || '').split('/');
  const allowed = NAV[me.role].map((n) => n[0]);
  shell(me);
  const view = allowed.includes(section || '') ? section || '' : '';
  const views = VIEWS[me.role];
  await guarded(() => (view === 'password' ? changePasswordScreen(false) : (views[view] || views[''])(id)));
}
window.addEventListener('hashchange', () => { if (state.me) route(); });

/* ---------- shared data loaders ---------- */

const load = {
  students: (q) => api('/students' + (q ? '?search=' + encodeURIComponent(q) : '')),
  lecturers: () => api('/lecturers'),
  programmes: () => api('/programs'),
  courses: () => api('/courses'),
  departments: () => api('/departments'),
  enrolments: () => api('/enrollments'),
  grades: () => api('/grades'),
};
const opts = (list, value, label) => list.map((x) => ({ value: x[value], label: typeof label === 'function' ? label(x) : x[label] }));

/* ---------- admin views ---------- */

function studentFields(programmes) {
  return [
    { name: 'studentNumber', label: 'Student number', required: true, maxlength: 30, half: true, hint: 'Also their username.' },
    { name: 'status', label: 'Status', type: 'select', required: true, half: true, options: ['ACTIVE', 'SUSPENDED', 'GRADUATED', 'WITHDRAWN'].map((s) => ({ value: s, label: s.charAt(0) + s.slice(1).toLowerCase() })) },
    { name: 'firstName', label: 'First name', required: true, maxlength: 80, half: true },
    { name: 'lastName', label: 'Last name', required: true, maxlength: 80, half: true },
    { name: 'email', label: 'Email', type: 'email', required: true, maxlength: 150 },
    { name: 'phone', label: 'Phone', type: 'tel', maxlength: 30, half: true },
    { name: 'dateOfBirth', label: 'Date of birth', type: 'date', half: true },
    { name: 'gender', label: 'Gender', maxlength: 30, half: true },
    { name: 'yearLevel', label: 'Year of study', type: 'number', min: 1, max: 10, required: true, half: true },
    { name: 'programId', label: 'Programme', type: 'select', required: true, numeric: true, options: opts(programmes, 'programId', 'programName') },
    { name: 'address', label: 'Address', type: 'textarea', maxlength: 250 },
  ];
}

async function studentsView() {
  const programmes = await load.programmes();
  const search = h('input', { class: 'search', type: 'search', placeholder: 'Search name or number', 'aria-label': 'Search students' });
  const holder = h('div');
  const isAdmin = state.me.role === 'ADMIN';

  async function refresh() {
    const rows = await load.students(search.value.trim());
    const cols = [
      { label: 'Number', render: (s) => s.studentNumber },
      { label: 'Name', render: (s) => s.firstName + ' ' + s.lastName },
      { label: 'Programme', render: (s) => s.program },
      { label: 'Year', cls: 'num', render: (s) => s.yearLevel },
      { label: 'Status', render: (s) => statusPill(s.status) },
    ];
    if (isAdmin) {
      cols.splice(3, 0, { label: 'Email', render: (s) => s.email });
      cols.push({ label: '', cls: 'actions', render: (s) => actions(
        btn('Edit', 'quiet', () => openForm({ title: 'Edit ' + s.firstName, fields: studentFields(programmes), values: s, onSubmit: async (v) => { await api('/students/' + s.studentId, { method: 'PUT', body: v }); toast('Student saved.'); refresh(); } }), 'Edit ' + s.firstName + ' ' + s.lastName),
        btn('Reset password', 'quiet', () => confirmDialog({ title: 'Reset password?', message: s.firstName + ' ' + s.lastName + ' will be signed out everywhere and must choose a new password.', confirmLabel: 'Reset password', onConfirm: async () => { const c = await api('/students/' + s.studentId + '/reset-password', { method: 'POST' }); showCredentials(s.firstName + ' ' + s.lastName, c); } }), 'Reset password for ' + s.firstName),
        btn('Delete', 'danger', () => confirmDialog({ title: 'Delete student?', message: 'This removes ' + s.firstName + ' ' + s.lastName + ', their sign-in, enrolments and marks. It cannot be undone.', confirmLabel: 'Delete student', danger: true, onConfirm: async () => { await api('/students/' + s.studentId, { method: 'DELETE' }); toast('Student deleted.'); refresh(); } }), 'Delete ' + s.firstName + ' ' + s.lastName)) });
    }
    holder.replaceChildren(table(cols, rows, search.value ? 'No students match that search.' : (isAdmin ? 'No students yet. Add the first one.' : 'None of your courses have students yet.')));
  }
  let timer;
  search.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => refresh().catch((e) => toast(e.message)), 250); });

  const add = isAdmin ? h('button', { class: 'btn', type: 'button', onclick: () => {
    if (!programmes.length) return toast('Add a programme first.');
    openForm({ title: 'New student', fields: studentFields(programmes), values: { status: 'ACTIVE', yearLevel: 1 }, submitLabel: 'Create student',
      onSubmit: async (v) => { const created = await api('/students', { method: 'POST', body: v }); refresh(); showCredentials(created.firstName + ' ' + created.lastName, created); } });
  } }, 'New student') : null;
  page(isAdmin ? 'Students' : 'My students', isAdmin ? null : 'Students enrolled in the courses you teach.', [search, add], holder);
  await refresh();
}

async function lecturersView() {
  const [departments, courses] = await Promise.all([load.departments(), load.courses()]);
  const fields = [
    { name: 'firstName', label: 'First name', required: true, maxlength: 80, half: true },
    { name: 'lastName', label: 'Last name', required: true, maxlength: 80, half: true },
    { name: 'email', label: 'Email', type: 'email', required: true, maxlength: 100, hint: 'Also their username.' },
    { name: 'departmentId', label: 'Department', type: 'select', required: true, numeric: true, options: opts(departments, 'departmentId', 'departmentName') },
  ];
  const holder = h('div');
  async function refresh() {
    const rows = await load.lecturers();
    holder.replaceChildren(table([
      { label: 'Name', render: (l) => l.firstName + ' ' + l.lastName },
      { label: 'Email', render: (l) => l.email },
      { label: 'Department', render: (l) => l.department },
      { label: '', cls: 'actions', render: (l) => actions(
        btn('Courses', 'quiet', () => manageCourses({ title: 'Courses taught by ' + l.firstName, courses, load: () => api('/lecturers/' + l.lecturerId + '/courses'), add: (c) => api('/lecturers/' + l.lecturerId + '/courses/' + c, { method: 'POST' }), remove: (c) => api('/lecturers/' + l.lecturerId + '/courses/' + c, { method: 'DELETE' }) }), 'Courses for ' + l.firstName),
        btn('Edit', 'quiet', () => openForm({ title: 'Edit ' + l.firstName, fields, values: l, onSubmit: async (v) => { await api('/lecturers/' + l.lecturerId, { method: 'PUT', body: v }); toast('Lecturer saved.'); refresh(); } }), 'Edit ' + l.firstName),
        btn('Reset password', 'quiet', () => confirmDialog({ title: 'Reset password?', message: l.firstName + ' ' + l.lastName + ' will be signed out everywhere and must choose a new password.', confirmLabel: 'Reset password', onConfirm: async () => { const c = await api('/lecturers/' + l.lecturerId + '/reset-password', { method: 'POST' }); showCredentials(l.firstName + ' ' + l.lastName, c); } }), 'Reset password for ' + l.firstName),
        btn('Delete', 'danger', () => confirmDialog({ title: 'Delete lecturer?', message: 'This removes ' + l.firstName + ' ' + l.lastName + ' and their sign-in.', confirmLabel: 'Delete lecturer', danger: true, onConfirm: async () => { await api('/lecturers/' + l.lecturerId, { method: 'DELETE' }); toast('Lecturer deleted.'); refresh(); } }), 'Delete ' + l.firstName)) },
    ], rows, 'No lecturers yet. Add the first one.'));
  }
  const add = h('button', { class: 'btn', type: 'button', onclick: () => {
    if (!departments.length) return toast('Add a department first.');
    openForm({ title: 'New lecturer', fields, submitLabel: 'Create lecturer', onSubmit: async (v) => { const created = await api('/lecturers', { method: 'POST', body: v }); refresh(); showCredentials(created.firstName + ' ' + created.lastName, created); } });
  } }, 'New lecturer');
  page('Lecturers', null, add, holder);
  await refresh();
}

/** Plain create/edit/delete page for simple records. */
async function simpleView({ title, singular, path, idKey, fields, columns, extraActions, deleteMessage, prepare }) {
  const ctx = prepare ? await prepare() : {};
  const holder = h('div');
  const F = typeof fields === 'function' ? fields(ctx) : fields;
  async function refresh() {
    const rows = await api(path);
    holder.replaceChildren(table([...columns(ctx), { label: '', cls: 'actions', render: (r) => actions(
      ...(extraActions ? extraActions(r, ctx, refresh) : []),
      btn('Edit', 'quiet', () => openForm({ title: 'Edit ' + singular, fields: F, values: r, onSubmit: async (v) => { await api(path + '/' + r[idKey], { method: 'PUT', body: v }); toast(singular + ' saved.'); refresh(); } }), 'Edit ' + singular),
      btn('Delete', 'danger', () => confirmDialog({ title: 'Delete ' + singular + '?', message: deleteMessage(r), confirmLabel: 'Delete ' + singular, danger: true, onConfirm: async () => { await api(path + '/' + r[idKey], { method: 'DELETE' }); toast(singular + ' deleted.'); refresh(); } }), 'Delete ' + singular)) }],
    rows, 'Nothing here yet. Add the first ' + singular + '.'));
  }
  const add = h('button', { class: 'btn', type: 'button', onclick: () => openForm({ title: 'New ' + singular, fields: F, submitLabel: 'Create ' + singular, onSubmit: async (v) => { await api(path, { method: 'POST', body: v }); toast(singular + ' created.'); refresh(); } }) }, 'New ' + singular);
  page(title, null, add, holder);
  await refresh();
}

const departmentsView = () => simpleView({
  title: 'Departments', singular: 'department', path: '/departments', idKey: 'departmentId',
  fields: [{ name: 'departmentName', label: 'Name', required: true, maxlength: 100 }],
  columns: () => [{ label: 'Name', render: (d) => d.departmentName }],
  deleteMessage: (d) => 'Delete ' + d.departmentName + '? This fails if courses or lecturers still belong to it.',
});

const programmesView = () => simpleView({
  title: 'Programmes', singular: 'programme', path: '/programs', idKey: 'programId',
  prepare: async () => ({ courses: await load.courses() }),
  fields: [{ name: 'programName', label: 'Name', required: true, maxlength: 150 }, { name: 'duration', label: 'Length in years', type: 'number', min: 1, max: 10, required: true }],
  columns: () => [{ label: 'Name', render: (p) => p.programName }, { label: 'Years', cls: 'num', render: (p) => p.duration }],
  extraActions: (p, ctx) => [btn('Courses', 'quiet', () => manageCourses({ title: 'Courses in ' + p.programName, courses: ctx.courses, load: () => api('/programs/' + p.programId + '/courses'), add: (c) => api('/programs/' + p.programId + '/courses/' + c, { method: 'POST' }), remove: (c) => api('/programs/' + p.programId + '/courses/' + c, { method: 'DELETE' }) }), 'Courses in ' + p.programName)],
  deleteMessage: (p) => 'Delete ' + p.programName + '? This fails while students are still in it.',
});

const coursesView = () => simpleView({
  title: 'Courses', singular: 'course', path: '/courses', idKey: 'courseId',
  prepare: async () => ({ departments: await load.departments() }),
  fields: (ctx) => [
    { name: 'courseCode', label: 'Code', required: true, maxlength: 20, half: true },
    { name: 'courseName', label: 'Name', required: true, maxlength: 150, half: true },
    { name: 'credits', label: 'Credits', type: 'number', min: 1, max: 200, required: true, half: true },
    { name: 'semester', label: 'Semester', type: 'select', required: true, numeric: true, half: true, options: [{ value: 1, label: 'Semester 1' }, { value: 2, label: 'Semester 2' }] },
    { name: 'departmentId', label: 'Department', type: 'select', required: true, numeric: true, options: opts(ctx.departments, 'departmentId', 'departmentName') },
    { name: 'description', label: 'Description', type: 'textarea', maxlength: 1000 },
  ],
  columns: () => [
    { label: 'Code', render: (c) => c.courseCode }, { label: 'Name', render: (c) => c.courseName },
    { label: 'Department', render: (c) => c.department }, { label: 'Credits', cls: 'num', render: (c) => c.credits },
    { label: 'Semester', cls: 'num', render: (c) => c.semester },
  ],
  deleteMessage: (c) => 'Delete ' + c.courseCode + '? This is refused while students are enrolled.',
});

async function enrolmentsView() {
  const [students, courses] = await Promise.all([load.students(), load.courses()]);
  const holder = h('div');
  async function refresh() {
    const rows = await load.enrolments();
    holder.replaceChildren(table([
      { label: 'Student', render: (e) => e.studentNumber + ' · ' + e.student },
      { label: 'Course', render: (e) => e.courseCode + ' · ' + e.course },
      { label: 'Enrolled', render: (e) => date(e.enrollmentDate) },
      { label: 'Status', render: (e) => statusPill(e.status) },
      { label: '', cls: 'actions', render: (e) => btn('Remove', 'danger', () => confirmDialog({ title: 'Remove enrolment?', message: e.student + ' will be taken out of ' + e.courseCode + '. Any marks for it are deleted.', confirmLabel: 'Remove enrolment', danger: true, onConfirm: async () => { await api('/enrollments/' + e.enrollmentId, { method: 'DELETE' }); toast('Enrolment removed.'); refresh(); } }), 'Remove ' + e.student + ' from ' + e.courseCode) },
    ], rows, 'No enrolments yet.'));
  }
  const add = h('button', { class: 'btn', type: 'button', onclick: () => {
    if (!students.length || !courses.length) return toast('Add students and courses first.');
    openForm({ title: 'Enrol a student', submitLabel: 'Enrol student',
      fields: [
        { name: 'studentId', label: 'Student', type: 'select', required: true, numeric: true, options: opts(students, 'studentId', (s) => s.studentNumber + ' · ' + s.firstName + ' ' + s.lastName) },
        { name: 'courseId', label: 'Course', type: 'select', required: true, numeric: true, options: opts(courses, 'courseId', (c) => c.courseCode + ' · ' + c.courseName) }],
      onSubmit: async (v) => { await api('/enrollments', { method: 'POST', body: v }); toast('Student enrolled.'); refresh(); } });
  } }, 'Enrol student');
  page('Enrolments', null, add, holder);
  await refresh();
}

/* ---------- marks (admin + lecturer) ---------- */

function finalPreview(a, t, e) { return Math.round((a * 0.3 + t * 0.3 + e * 0.4) * 100) / 100; }
function letterFor(m) { return m >= 75 ? 'A' : m >= 70 ? 'B' : m >= 60 ? 'C' : m >= 50 ? 'D' : 'F'; }

async function gradesView() {
  const isAdmin = state.me.role === 'ADMIN';
  const [enrolments, grades] = await Promise.all([load.enrolments(), load.grades()]);
  const byEnrolment = new Map(grades.map((g) => [g.enrollmentId, g]));
  const courseNames = [...new Map(enrolments.map((e) => [e.courseId, e.courseCode + ' · ' + e.course])).entries()];
  const filter = h('select', { 'aria-label': 'Filter by course' }, h('option', { value: '' }, 'All courses'), courseNames.map(([id, name]) => h('option', { value: id }, name)));
  const holder = h('div');

  function draw() {
    const rows = enrolments.filter((e) => !filter.value || String(e.courseId) === filter.value);
    holder.replaceChildren(table([
      { label: 'Student', render: (e) => e.studentNumber + ' · ' + e.student },
      { label: 'Course', render: (e) => e.courseCode },
      { label: 'Assignment', cls: 'num', render: (e) => mark((byEnrolment.get(e.enrollmentId) || {}).assignmentMark) },
      { label: 'Test', cls: 'num', render: (e) => mark((byEnrolment.get(e.enrollmentId) || {}).testMark) },
      { label: 'Exam', cls: 'num', render: (e) => mark((byEnrolment.get(e.enrollmentId) || {}).examMark) },
      { label: 'Final', cls: 'num', render: (e) => mark((byEnrolment.get(e.enrollmentId) || {}).finalMark) },
      { label: 'Grade', render: (e) => stamp((byEnrolment.get(e.enrollmentId) || {}).letterGrade) },
      { label: '', cls: 'actions', render: (e) => {
        const g = byEnrolment.get(e.enrollmentId);
        const edit = btn(g ? 'Edit marks' : 'Enter marks', g ? 'quiet' : '', () => enterMarks(e, g), (g ? 'Edit marks for ' : 'Enter marks for ') + e.student + ' in ' + e.courseCode);
        const del = g && isAdmin ? btn('Clear', 'danger', () => confirmDialog({ title: 'Clear marks?', message: 'The marks for ' + e.student + ' in ' + e.courseCode + ' will be deleted.', confirmLabel: 'Clear marks', danger: true, onConfirm: async () => { await api('/grades/' + g.gradeId, { method: 'DELETE' }); byEnrolment.delete(e.enrollmentId); toast('Marks cleared.'); draw(); } }), 'Clear marks for ' + e.student) : null;
        return actions(edit, del);
      } },
    ], rows, 'No enrolments to mark yet.'));
  }

  function enterMarks(e, g) {
    const f = (name, label) => ({ name, label, type: 'number', min: 0, max: 100, step: '0.1', required: true, half: true });
    openForm({
      title: (g ? 'Edit marks' : 'Enter marks') + ' · ' + e.student, submitLabel: 'Save marks', values: g || {},
      fields: [f('assignmentMark', 'Assignment (30%)'), f('testMark', 'Test (30%)'), f('examMark', 'Exam (40%)')],
      after: (c) => {
        const out = h('p', { class: 'muted', 'aria-live': 'polite' }, 'Final mark appears here.');
        const upd = () => {
          const [a, t, x] = [c.assignmentMark, c.testMark, c.examMark].map((i) => i.value);
          if (a === '' || t === '' || x === '') return;
          const fin = finalPreview(+a, +t, +x);
          out.textContent = 'Final mark ' + fin + ', grade ' + letterFor(fin) + '.';
        };
        for (const k of ['assignmentMark', 'testMark', 'examMark']) c[k].addEventListener('input', upd);
        upd();
        return out;
      },
      onSubmit: async (v) => {
        const body = { enrollmentId: e.enrollmentId, ...v };
        const saved = g ? await api('/grades/' + g.gradeId, { method: 'PUT', body }) : await api('/grades', { method: 'POST', body });
        byEnrolment.set(e.enrollmentId, saved);
        toast('Marks saved.');
        draw();
      },
    });
  }
  filter.addEventListener('change', draw);
  page(isAdmin ? 'Grades' : 'Marks', 'Final mark is 30% assignment, 30% test and 40% exam. A is 75 and above, B 70, C 60, D 50.', courseNames.length ? filter : null, holder);
  draw();
}

/* ---------- admin overview, lecturer courses, student record ---------- */

async function overviewView() {
  const [students, lecturers, programmes, courses, departments, enrolments] = await Promise.all(
    [load.students(), load.lecturers(), load.programmes(), load.courses(), load.departments(), load.enrolments()]);
  const row = (to, label, n) => h('a', { href: '#/' + to }, h('span', {}, label), h('strong', {}, n));
  page('Overview', 'What is on record right now.', null, h('div', { class: 'panel records' },
    row('students', 'Students', students.length), row('lecturers', 'Lecturers', lecturers.length),
    row('programmes', 'Programmes', programmes.length), row('courses', 'Courses', courses.length),
    row('departments', 'Departments', departments.length), row('enrolments', 'Enrolments', enrolments.length)));
}

async function lecturerHome() {
  const [courses, enrolments] = await Promise.all([api('/courses/mine'), load.enrolments()]);
  const counts = new Map();
  for (const e of enrolments) counts.set(e.courseId, (counts.get(e.courseId) || 0) + 1);
  page('My courses', 'Courses you are assigned to teach.', h('a', { class: 'btn', href: '#/grades' }, 'Enter marks'), table([
    { label: 'Code', render: (c) => c.courseCode }, { label: 'Name', render: (c) => c.courseName },
    { label: 'Semester', cls: 'num', render: (c) => c.semester }, { label: 'Credits', cls: 'num', render: (c) => c.credits },
    { label: 'Students', cls: 'num', render: (c) => counts.get(c.courseId) || 0 },
  ], courses, 'You are not assigned to any courses yet. Ask an administrator.'));
}

async function studentHome() {
  const [s, enrolments, grades] = await Promise.all([api('/students/' + state.me.studentId), load.enrolments(), load.grades()]);
  const byEnrolment = new Map(grades.map((g) => [g.enrollmentId, g]));
  const finals = grades.map((g) => g.finalMark).filter((m) => m !== null && m !== undefined);
  const average = finals.length ? finals.reduce((a, b) => a + b, 0) / finals.length : null;
  const profile = h('div', { class: 'panel transcript' },
    h('div', {}, h('h2', {}, s.firstName + ' ' + s.lastName),
      h('dl', {}, h('dt', {}, 'Student number'), h('dd', {}, s.studentNumber), h('dt', {}, 'Programme'), h('dd', {}, s.program),
        h('dt', {}, 'Year of study'), h('dd', {}, s.yearLevel), h('dt', {}, 'Status'), h('dd', {}, statusPill(s.status)),
        h('dt', {}, 'Email'), h('dd', {}, s.email))),
    average === null ? h('p', { class: 'muted' }, 'No marks yet.') : h('div', { class: 'avg' }, h('span', { class: 'stamp big', 'data-g': letterFor(average) }, letterFor(average)), h('span', { class: 'caption' }, 'Average ' + mark(average))));
  page('My record', null, null, profile, h('div', { style: 'height:1.25rem' }), table([
    { label: 'Course', render: (e) => e.courseCode + ' · ' + e.course },
    { label: 'Assignment', cls: 'num', render: (e) => mark((byEnrolment.get(e.enrollmentId) || {}).assignmentMark) },
    { label: 'Test', cls: 'num', render: (e) => mark((byEnrolment.get(e.enrollmentId) || {}).testMark) },
    { label: 'Exam', cls: 'num', render: (e) => mark((byEnrolment.get(e.enrollmentId) || {}).examMark) },
    { label: 'Final', cls: 'num', render: (e) => mark((byEnrolment.get(e.enrollmentId) || {}).finalMark) },
    { label: 'Grade', render: (e) => stamp((byEnrolment.get(e.enrollmentId) || {}).letterGrade) },
  ], enrolments, 'You are not enrolled in any courses yet.'));
}

const VIEWS = {
  ADMIN: { '': overviewView, students: studentsView, lecturers: lecturersView, programmes: programmesView, courses: coursesView, departments: departmentsView, enrolments: enrolmentsView, grades: gradesView },
  LECTURER: { '': lecturerHome, students: studentsView, grades: gradesView },
  STUDENT: { '': studentHome },
};

route();
