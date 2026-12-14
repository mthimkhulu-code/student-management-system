// Entry point: decides what to show (sign in, first-time password, or the app) and routes pages.
import { h, reload, icon } from './dom.js';
import { api, session, setToken, setExpiredHandler } from './api.js';
import { renderShell, NAV, openPalette, shortcutOpensSearch, clearSearchCache } from './shell.js';
import { skeletonPage, errorState } from './ui.js';
import { loginScreen, forcedChangeScreen, accountView } from './views/auth.js';
import { landingScreen } from './views/landing.js';
import { VIEWS } from './views/index.js';

const $app = document.getElementById('app');
let shell = null;
let navToken = 0;

// Every signed-in page: a title strip with breadcrumbs and actions, then the content.
function paintPage({ title, actions, lead, subtitle }, content) {
  shell.page.replaceChildren(
    h('div', { class: 'strip' }, h('h1', {}, title), shell.crumbs, actions ? h('div', { class: 'actions' }, actions) : null),
    h('div', { class: 'page-body' }, lead || null, subtitle ? h('p', { class: 'page-note' }, subtitle) : null, content));
}

function logout() {
  setToken(null);
  session.me = null;
  shell = null;
  clearSearchCache();
  location.hash = '#/signin';
  route();
}

function afterAuth() { shell = null; location.hash = '#/'; route(); }

setExpiredHandler(() => { shell = null; $app.replaceChildren(loginScreen({ message: 'Your session ended. Sign in again.', onDone: afterAuth })); document.title = 'Sign in | Veltrix'; });

function parse() {
  const [section = '', id, sub] = location.hash.replace(/^#\/?/, '').split('/');
  return { section, id: id || null, sub: sub || null };
}

// Signed out: "#/..." asks for the app, so show sign-in. Anything else is the front page or a section of it.
function showPublic() {
  const hash = location.hash;
  if (hash.startsWith('#/') && hash !== '#/') {
    if (!$app.querySelector('#u')) $app.replaceChildren(loginScreen({ onDone: afterAuth }));
    document.title = 'Sign in | Veltrix';
    window.scrollTo(0, 0);
    return;
  }
  document.title = 'Veltrix student records';
  if ($app.querySelector('.site')) return; // the browser handles the jump to a section
  $app.replaceChildren(landingScreen());
  const target = hash.length > 1 && !hash.startsWith('#/') ? document.getElementById(hash.slice(1)) : null;
  if (target) target.scrollIntoView(); else window.scrollTo(0, 0);
}

async function route() {
  if (!session.token) {
    shell = null;
    showPublic();
    return;
  }
  if (!session.me) {
    try { session.me = await api('/me'); } catch (e) {
      if (e.status === 401) return;
      $app.replaceChildren(loginScreen({ message: e.message, onDone: afterAuth }));
      return;
    }
  }
  const me = session.me;
  if (me.mustChangePassword) {
    shell = null;
    $app.replaceChildren(forcedChangeScreen({ onDone: afterAuth, onLogout: logout }));
    document.title = 'Choose a password | Veltrix';
    return;
  }
  if (!shell || shell.user !== me.username) {
    shell = { user: me.username, ...renderShell(me, { onLogout: logout }) };
    $app.replaceChildren(shell.root);
  }

  let { section, id, sub } = parse();
  const allowed = NAV[me.role].flatMap((g) => g.items).map((i) => i[0]);
  const views = VIEWS[me.role];
  let view;
  if (section === 'account') view = () => accountView({ me, onDone: () => { shell = null; route(); } });
  else if (!allowed.includes(section)) { history.replaceState(null, '', '#/'); section = ''; id = null; sub = null; view = () => views[''].list({ me }); }
  else {
    const entry = views[section];
    const fn = id && entry.detail ? entry.detail : entry.list;
    view = () => fn({ me, id, sub });
  }

  const token = ++navToken;
  shell.setActive(section);
  // Only show the skeleton if loading is slow enough to notice.
  const timer = setTimeout(() => { if (token === navToken) paintPage({ title: '\u00a0' }, skeletonPage()); }, 140);
  let result;
  try { result = await view(); } catch (e) {
    clearTimeout(timer);
    if (token !== navToken || e.status === 401) return;
    shell.setCrumbs([{ label: 'Something went wrong' }]);
    paintPage({ title: 'That did not load' }, errorState(e.message, reload));
    return;
  }
  clearTimeout(timer);
  if (token !== navToken) return;

  shell.setCrumbs([{ label: 'Home', href: '#/' }, ...(result.crumbs || [{ label: result.title }])]);
  paintPage(result, result.content);
  document.title = (result.docTitle || result.title) + ' | Veltrix';
  window.scrollTo(0, 0);
  if (!document.activeElement || document.activeElement === document.body) shell.page.focus({ preventScroll: true });
}

// The skip link must move focus, not change the address: the router owns the hash.
document.querySelector('.skip').addEventListener('click', (e) => {
  e.preventDefault();
  const main = document.getElementById('page');
  if (main) { main.setAttribute('tabindex', '-1'); main.focus(); }
});

window.addEventListener('hashchange', route);
window.addEventListener('app:reload', route);
document.addEventListener('keydown', (e) => {
  if (session.me && shell && shortcutOpensSearch(e)) { e.preventDefault(); openPalette(session.me); }
});

route();
