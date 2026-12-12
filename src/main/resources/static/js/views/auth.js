// Sign-in, first-time password change and the account page.
import { h, icon, toast } from '../dom.js';
import { api, session, setToken } from '../api.js';
import { setBusy, panel } from '../ui.js';

function brandSide() {
  return h('div', { class: 'auth-brand' },
    h('div', { class: 'brand-mark' }, icon('brand', 24)),
    h('div', { class: 'auth-art', 'aria-hidden': 'true' }, h('div', { class: 'art-ring' }), h('div', { class: 'art-book' }, icon('brand', 52)), h('div', { class: 'art-dot' })),
    h('div', { class: 'auth-copy' }, h('span', { class: 'eyebrow' }, 'The academic workspace'), h('h2', {}, 'A clearer view of the whole academic journey.'), h('p', {}, 'One considered space for people, courses, assessments and results.')),
    h('ul', {},
      h('li', {}, icon('check', 16), 'Students follow their courses and results'),
      h('li', {}, icon('check', 16), 'Lecturers enter marks for the courses they teach'),
      h('li', {}, icon('check', 16), 'Administrators manage people and academic records')));
}

function authFrame(card) {
  return h('div', { class: 'auth' }, brandSide(), h('main', { class: 'auth-form', id: 'page' }, card));
}

function passwordField(id, label, { autocomplete, hint } = {}) {
  const input = h('input', { id, type: 'password', autocomplete, required: true, maxlength: 72, 'aria-describedby': id + '-err' });
  const toggle = h('button', { type: 'button', class: 'btn ghost icon small', 'aria-label': 'Show ' + label.toLowerCase() }, icon('eye', 16));
  toggle.addEventListener('click', () => {
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    toggle.replaceChildren(icon(show ? 'eyeoff' : 'eye', 16));
    toggle.setAttribute('aria-label', (show ? 'Hide ' : 'Show ') + label.toLowerCase());
  });
  const err = h('div', { class: 'field-error', id: id + '-err' });
  return { input, err, el: h('div', { class: 'field' }, h('label', { for: id }, label), h('div', { class: 'pw-wrap' }, input, toggle), hint ? h('span', { class: 'hint' }, hint) : null, err) };
}

export function loginScreen({ message, onDone }) {
  const error = h('div', { class: 'alert' + (message ? '' : ' hidden'), role: 'alert' }, icon('alert', 18), h('span', {}, message || ''));
  const user = h('input', { id: 'u', name: 'username', autocomplete: 'username', maxlength: 100, autocapitalize: 'none', spellcheck: 'false', 'aria-describedby': 'u-err' });
  const userErr = h('div', { class: 'field-error', id: 'u-err' });
  const pass = passwordField('p', 'Password', { autocomplete: 'current-password' });
  const go = h('button', { class: 'btn', type: 'submit', style: 'min-height:2.6rem' }, 'Sign in');
  const form = h('form', { novalidate: true }, error,
    h('div', { class: 'field' }, h('label', { for: 'u' }, 'Username'), user,
      h('span', { class: 'hint' }, 'Students use their student number. Lecturers use their email address.'), userErr),
    pass.el, go);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    error.classList.add('hidden');
    userErr.textContent = user.value.trim() ? '' : 'Enter your username.';
    pass.err.textContent = pass.input.value ? '' : 'Enter your password.';
    user.setAttribute('aria-invalid', String(!!userErr.textContent));
    pass.input.setAttribute('aria-invalid', String(!!pass.err.textContent));
    if (userErr.textContent) return user.focus();
    if (pass.err.textContent) return pass.input.focus();
    setBusy(go, true);
    try {
      const res = await api('/auth/login', { method: 'POST', body: { username: user.value.trim(), password: pass.input.value } });
      setToken(res.token);
      session.me = null;
      onDone();
    } catch (err) {
      error.lastChild.textContent = err.message;
      error.classList.remove('hidden');
      setBusy(go, false);
      pass.input.value = '';
      pass.input.focus();
    }
  });
  const card = h('div', { class: 'auth-card' },
    h('div', { class: 'auth-top' }, h('div', { class: 'brand-mark' }, icon('brand', 20)), h('strong', {}, 'ATLAS')),
    h('header', {}, h('span', { class: 'eyebrow' }, 'Your institution, connected'), h('h1', {}, 'Welcome back.'), h('p', {}, 'Sign in to continue to your academic workspace.')), form);
  setTimeout(() => user.focus(), 0);
  return authFrame(card);
}

/** Shared by the first-time screen and the account page. */
function passwordForm({ forced, onDone }) {
  const error = h('div', { class: 'alert hidden', role: 'alert' }, icon('alert', 18), h('span'));
  const current = passwordField('cp', forced ? 'Temporary password' : 'Current password', { autocomplete: 'current-password' });
  const next = passwordField('np', 'New password', { autocomplete: 'new-password', hint: 'At least 10 characters.' });
  const again = passwordField('np2', 'Repeat new password', { autocomplete: 'new-password' });
  const go = h('button', { class: 'btn', type: 'submit' }, 'Save new password');
  const form = h('form', { novalidate: true, style: 'display:grid;gap:1rem' }, error, current.el, next.el, again.el, go);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    error.classList.add('hidden');
    const problems = [
      [current, current.input.value ? '' : 'Enter your ' + (forced ? 'temporary' : 'current') + ' password.'],
      [next, next.input.value.length >= 10 ? '' : 'Use at least 10 characters.'],
      [again, again.input.value === next.input.value ? '' : 'The two new passwords are different.'],
    ];
    for (const [f, msg] of problems) { f.err.textContent = msg; f.input.setAttribute('aria-invalid', String(!!msg)); }
    const bad = problems.find(([, msg]) => msg);
    if (bad) return bad[0].input.focus();
    setBusy(go, true);
    try {
      const res = await api('/auth/change-password', { method: 'POST', body: { currentPassword: current.input.value, newPassword: next.input.value } });
      setToken(res.token);
      session.me = null;
      toast('Password changed.', 'success');
      onDone();
    } catch (err) {
      error.lastChild.textContent = err.message;
      error.classList.remove('hidden');
      setBusy(go, false);
    }
  });
  return { form, focus: () => current.input.focus() };
}

export function forcedChangeScreen({ onDone, onLogout }) {
  const f = passwordForm({ forced: true, onDone });
  const card = h('div', { class: 'auth-card' },
    h('div', { class: 'auth-top' }, h('div', { class: 'brand-mark' }, icon('cap', 18)), h('strong', {}, 'Student records')),
    h('header', {}, h('h1', {}, 'Choose your password'), h('p', {}, 'You signed in with a temporary password. Set your own to continue.')),
    f.form, h('button', { type: 'button', class: 'btn ghost', onclick: onLogout }, 'Sign out instead'));
  setTimeout(f.focus, 0);
  return authFrame(card);
}

export async function accountView({ me, onDone }) {
  const f = passwordForm({ forced: false, onDone });
  return {
    title: 'Account', subtitle: 'Your sign-in details and password.', crumbs: [{ label: 'Account' }],
    content: h('div', { class: 'grid-2' },
      panel('Change password', f.form, { subtitle: 'You stay signed in on this device. Other sessions are signed out.' }),
      panel('Your account', h('dl', { class: 'details' },
        h('dt', {}, 'Username'), h('dd', {}, me.username),
        h('dt', {}, 'Email'), h('dd', {}, me.email || '–'),
        h('dt', {}, 'Role'), h('dd', {}, me.role.charAt(0) + me.role.slice(1).toLowerCase())))),
  };
}
