// The public front page. Every claim here describes something the back end actually does.
import { h, icon, letterFor, mark } from '../dom.js';
import { openDialog, stamp } from '../ui.js';
import { logo } from '../logo.js';

const REPO = 'https://github.com/mthimkhulu-code/student-management-system';

const NAV_LINKS = [['#marks', 'How marks work'], ['#roles', 'Who it’s for'], ['#privacy', 'Privacy'], ['#questions', 'Questions']];

const wordmark = (options) => h('a', { class: 'wordmark', href: '#top', 'aria-label': 'Veltrix, back to the top' }, logo(options));

/** A framed photograph. Drop the file into css/photos and it appears; see docs/REDESIGN.md for the brief. */
function photo(file, alt, ratio, width, height) {
  // Not lazy: a missing file has to be noticed before the visitor scrolls to it, or the page would jump.
  const img = h('img', { alt, width, height, decoding: 'async', fetchpriority: 'low' });
  const figure = h('figure', { class: 'photo ' + ratio, 'data-file': file }, img);
  img.addEventListener('error', () => figure.classList.add('missing'));
  img.src = '/css/photos/' + file;
  return figure;
}

function header() {
  const links = () => NAV_LINKS.map(([href, label]) => h('a', { href }, label));
  const menu = h('button', { type: 'button', class: 'btn ghost icon menu-button', 'aria-label': 'Open menu', 'aria-haspopup': 'dialog' }, icon('menu', 22));
  menu.addEventListener('click', () => {
    const close = h('button', { type: 'button', class: 'btn ghost icon', 'aria-label': 'Close menu' }, icon('x', 20));
    const body = h('nav', { class: 'drawer-inner', 'aria-label': 'Menu' }, close, links(), h('a', { class: 'btn large', href: '#/signin' }, 'Sign in'));
    const dlg = openDialog(body, { cls: 'drawer', label: 'Menu' });
    close.addEventListener('click', dlg.close);
    // A link closes the drawer at once, so focus and scrolling are not trapped behind it.
    body.addEventListener('click', (e) => { if (e.target.closest('a')) dlg.dialog.close(); });
  });
  return h('header', { class: 'site-header' }, h('div', { class: 'wrap' }, wordmark(),
    h('nav', { class: 'site-nav', 'aria-label': 'Main' }, links()),
    h('a', { class: 'btn secondary header-cta', href: '/apply.html' }, 'Apply for admission'), h('a', { class: 'btn header-cta', href: '#/signin' }, 'Sign in'), menu));
}

/* ---------- the working mark sheet ---------- */

const SHEET = [
  { name: 'Assignment 1', weight: 20, max: 50, value: 41 },
  { name: 'Semester test', weight: 30, max: 60, value: 47 },
  { name: 'Exam', weight: 50, max: 100, value: 78 },
];

// Same rules as GradeServiceImpl: every assessment marked, weights totalling 100%, rounded to two places.
function markSheet() {
  const result = h('div', { class: 'sheet-result', 'aria-live': 'polite', 'aria-atomic': 'true' });
  const rows = SHEET.map((a) => {
    const input = h('input', { type: 'number', inputmode: 'decimal', min: 0, max: a.max, step: 'any', value: a.value, 'aria-label': a.name + ' mark out of ' + a.max });
    const counts = h('td', {});
    input.addEventListener('input', () => paint());
    return { a, input, counts, el: h('tr', {}, h('th', { scope: 'row' }, a.name), h('td', { class: 'col-weight' }, a.weight + '%'),
      h('td', {}, input, ' ', h('span', { class: 'of' }, '/ ' + a.max)), counts) };
  });

  function paint() {
    let total = 0;
    let problem = '';
    for (const r of rows) {
      const raw = r.input.value.trim();
      const n = Number(raw);
      const over = raw !== '' && (n < 0 || n > r.a.max);
      r.input.setAttribute('aria-invalid', String(over));
      if (raw === '' || over) {
        r.counts.textContent = '–';
        problem = problem || (over ? r.a.name + ' must be between 0 and ' + r.a.max + '.' : r.a.name + ' has no mark yet.');
      } else {
        const part = (n / r.a.max) * r.a.weight;
        total += part;
        r.counts.textContent = mark(part);
      }
    }
    if (problem) {
      result.replaceChildren(h('div', {}, h('span', { class: 'label' }, 'Final mark'), h('strong', { class: 'final pending' }, 'In progress'), h('span', { class: 'label' }, problem)));
      return;
    }
    const final = Math.round(total * 100) / 100;
    result.replaceChildren(h('div', {}, h('span', { class: 'label' }, 'Final mark'), h('strong', { class: 'final' }, final + '%')), stamp(letterFor(final), true));
  }

  const el = h('section', { class: 'sheet', id: 'sheet', 'aria-labelledby': 'sheet-title' },
    h('div', { class: 'sheet-head' }, h('h2', { id: 'sheet-title' }, 'Introduction to Programming'), h('span', {}, 'Example. Change a mark.')),
    h('table', {}, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Assessment'), h('th', { scope: 'col', class: 'col-weight' }, 'Weight'), h('th', { scope: 'col' }, 'Mark'), h('th', { scope: 'col' }, 'Counts'))),
      h('tbody', {}, rows.map((r) => r.el))),
    result,
    h('p', { class: 'sheet-note' }, 'Each mark is divided by its maximum, then multiplied by its weight. Empty a box to see what a student sees before marking is finished.'));
  paint();
  return el;
}

/* ---------- story visuals: pieces of the interface, with made-up people ---------- */

const visual = (label, photoEl, ...cards) => h('figure', { class: 'visual', role: 'img', 'aria-label': label }, photoEl, h('div', { class: 'visual-cards', 'aria-hidden': 'true' }, cards));

const card = (title, meta, ...body) => h('div', { class: 'demo' }, h('div', { class: 'demo-head' }, h('strong', {}, title), meta ? h('span', {}, meta) : null), h('div', { class: 'demo-body' }, body));

const line = (name, value, done) => h('div', { class: 'demo-line' + (done ? ' done' : '') }, icon(done ? 'check' : 'calendar', 16), h('span', {}, name), h('span', { class: 'end' }, value));

const marksVisual = () => visual('Two courses: one still in progress because the exam is unmarked, one with a final mark of 68%, grade C.',
  photo('marking.jpg', 'A lecturer marking printed scripts at a desk beside an open laptop', 'r-4x3', 1600, 1200),
  card('Database Systems', '2 of 3 marked', line('Assignment', '30%', true), line('Semester test', '30%', true), line('Exam, not marked yet', '40%', false),
    h('p', { class: 'demo-total' }, h('span', {}, 'Final mark'), h('strong', { class: 'waiting' }, 'In progress'))),
  card('Data Structures', 'All marked', h('p', { class: 'demo-total' }, h('span', {}, h('small', {}, 'Final mark'), h('strong', {}, '68%')), stamp('C', true))));

const enrolVisual = () => visual('Enrolling by student number: two students are added and one number is not recognised.', null,
  card('Enrol students', 'CSC101',
    h('div', { class: 'demo-input' }, '41000105', h('br'), '41000106', h('br'), '41000199'),
    h('div', { class: 'demo-result ok' }, icon('check', 16), h('span', {}, 'Ayanda Zulu (41000105) enrolled')),
    h('div', { class: 'demo-result ok' }, icon('check', 16), h('span', {}, 'Lerato Molefe (41000106) enrolled')),
    h('div', { class: 'demo-result bad' }, icon('alert', 16), h('span', {}, '41000199: No student has that student number.'))));

const HIDDEN = ['Phone', 'Date of birth', 'Gender', 'Home address'];
const privacyVisual = () => visual('A student record as a lecturer sees it: name, number, programme and email, with phone, date of birth, gender and home address hidden.',
  photo('student-phone.jpg', 'A student checking results on a phone on a shaded campus bench', 'r-4x5', 1200, 1500),
  card('Thabo Mahlangu', 'As a lecturer sees it',
    h('dl', { class: 'demo-record' },
      [['Student number', '41000101'], ['Programme', 'BSc Information Technology'], ['Email', 't.mahlangu@example.ac.za']].map(([k, v]) => [h('dt', {}, k), h('dd', {}, v)]),
      HIDDEN.map((k) => [h('dt', {}, k), h('dd', {}, h('span', { class: 'redacted' }, 'Hidden'))]))));

const STEPS = ['Add departments and programmes', 'Add the courses', 'Add lecturers and students', 'Assign lecturers to their courses', 'Enrol students into courses', 'Set assessments and enter marks'];

/* ---------- role tabs ---------- */

const miniTable = (head, rows) => h('div', { class: 'table-scroll' }, h('table', { class: 'dt' },
  h('thead', {}, h('tr', {}, head.map(([t, cls]) => h('th', { scope: 'col', class: cls }, t)))),
  h('tbody', {}, rows.map((r) => h('tr', {}, r.map((c, i) => h('td', { class: head[i][1] }, c)))))));

const ROLES = [
  {
    id: 'student', nav: ['Dashboard', 'My courses', 'My grades'], active: 2, tab: 'Students', title: 'Your courses and your results',
    text: 'Sign in with your student number. You see your own record and nobody else’s.',
    points: ['Every assessment, its weight and due date', 'Your mark for each one as it is entered', 'A final mark and letter grade once all are in', 'Credits passed and your average'],
    preview: () => [h('h4', {}, 'My grades'), miniTable([['Course'], ['Final', 'num'], ['Grade']], [
      ['Introduction to Programming', '78.9%', stamp('A')], ['Database Systems', '68%', stamp('C')], ['Data Structures', h('span', { class: 'muted' }, 'In progress'), h('span', { class: 'muted' }, 'Not graded')]])],
  },
  {
    id: 'lecturer', nav: ['Dashboard', 'My courses', 'My students', 'Marks'], active: 0, tab: 'Lecturers', title: 'The courses you teach, and what still needs marking',
    text: 'Sign in with your email address. Your dashboard starts with the students who are waiting for a mark.',
    points: ['Enrol students into your courses by student number', 'Set assessments, up to 100% in total', 'Enter and correct marks per student', 'See how far marking has got in each course'],
    preview: () => [h('h4', {}, 'Waiting for marks'), miniTable([['Student'], ['Course'], ['Entered', 'num']], [
      ['Thabo Mahlangu', h('span', { class: 'code' }, 'CSC101'), '1 of 3'], ['Kagiso Tau', h('span', { class: 'code' }, 'CSC101'), '0 of 3'], ['Sipho Ndlovu', h('span', { class: 'code' }, 'CSC211'), '0 of 2']])],
  },
  {
    id: 'admin', nav: ['Dashboard', 'Students', 'Lecturers', 'Courses', 'Enrolments'], active: 0, tab: 'Administrators', title: 'People and academic structure',
    text: 'You create the records everyone else works from, and the accounts they sign in with.',
    points: ['Departments, programmes and courses', 'Student and lecturer accounts, and password resets', 'Enrolments and teaching assignments', 'A short list of what needs attention'],
    preview: () => [h('h4', {}, 'Needs attention'), miniTable([['Item'], ['Count', 'num']], [
      ['Enrolments waiting for marks', '6'], ['Active students not enrolled in any course', '1'], ['Courses with no students', '1']])],
  },
];

function roleTabs() {
  const tabs = ROLES.map((r, i) => h('button', { type: 'button', role: 'tab', id: 'tab-' + r.id, 'aria-controls': 'panel-' + r.id, 'aria-selected': String(i === 0), tabindex: i ? '-1' : '0' }, r.tab));
  const panels = ROLES.map((r, i) => h('div', { class: 'role-panel', role: 'tabpanel', id: 'panel-' + r.id, 'aria-labelledby': 'tab-' + r.id, hidden: i > 0 },
    h('div', {}, h('h3', {}, r.title), h('p', {}, r.text), h('ul', {}, r.points.map((p) => h('li', {}, p)))),
    h('figure', { class: 'preview' },
      h('div', { class: 'window' },
        h('div', { class: 'window-side', 'aria-hidden': 'true' }, h('span', { class: 'window-brand' }, logo({ height: 30 })),
          r.nav.map((n, x) => h('span', { class: x === r.active ? 'on' : null }, n))),
        h('div', { class: 'window-main' }, r.preview())),
      h('figcaption', {}, 'Made-up names and marks, to show the layout.'))));
  const select = (i) => {
    tabs.forEach((t, n) => { t.setAttribute('aria-selected', String(n === i)); t.tabIndex = n === i ? 0 : -1; });
    panels.forEach((p, n) => { p.hidden = n !== i; });
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(i));
    t.addEventListener('keydown', (e) => {
      const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      const next = (to + tabs.length) % tabs.length;
      select(next);
      tabs[next].focus();
    });
  });
  return [h('div', { class: 'role-tabs', role: 'tablist', 'aria-label': 'Choose a role' }, tabs), panels];
}

/* ---------- page ---------- */

const FACTS = [
  ['users', 'No public sign-up', 'An administrator creates every account.'],
  ['key', 'No default password', 'Temporary passwords are shown once, then replaced at first sign-in.'],
  ['alert', 'Guessing is slowed down', 'Five wrong passwords pause sign-in for 15 minutes.'],
  ['eye', 'Teaching is scoped', 'Lecturers reach students and marks only in their own courses.'],
];

const QUESTIONS = [
  ['How do I get an account?', 'Ask your institution’s administrator. They create it and give you a username and a temporary password. There is no sign-up form.'],
  ['What is my username?', 'Students use their student number. Lecturers use their email address.'],
  ['I forgot my password. What now?', 'Ask an administrator to reset it. You get a new temporary password and choose your own when you sign in. There is no reset-by-email.'],
  ['Why is my final mark still “In progress”?', 'A final mark needs two things: the assessment weights for the course add up to 100%, and every assessment has a mark for you. Until both are true, no final mark is shown.'],
  ['What do the letter grades mean?', 'A is 75% and up, B is 70 to 74, C is 60 to 69, D is 50 to 59, and F is below 50.'],
  ['Can I submit assignments or read announcements here?', 'No. Veltrix keeps records: courses, enrolments, assessments and marks. It does not host learning material, submissions, messages or notifications.'],
  ['Does it work on a phone?', 'Yes. It runs in the browser, so there is nothing to install. Closing the tab signs you out.'],
];

export function landingScreen() {
  const [tablist, panels] = roleTabs();
  const slots = new URLSearchParams(location.search).has('slots');
  return h('div', { class: 'site' + (slots ? ' show-slots' : ''), id: 'top' },
    header(),
    h('main', { id: 'page', tabindex: '-1' },
      h('section', { class: 'hero-band', 'aria-labelledby': 'hero-title' }, h('div', { class: 'wrap hero-grid' },
        h('div', { class: 'hero-copy' },
          h('h1', { id: 'hero-title' }, 'See how every final mark adds up.'),
          h('p', {}, 'Veltrix keeps courses, assessments and results for one institution. Lecturers enrol their classes and enter the marks, the system does the weighting, and each student sees their own result.'),
          h('div', { class: 'hero-actions' }, h('a', { class: 'btn large', href: '/apply.html' }, 'Apply for admission'), h('a', { class: 'btn secondary large', href: '#/signin' }, 'Sign in'))),
        h('div', { class: 'sheet-stack' }, markSheet()))),

      h('section', { class: 'wrap facts-strip', 'aria-label': 'How access works' }, h('ul', {}, FACTS.map(([ic, t, d]) => h('li', {}, h('span', { class: 'fact-icon' }, icon(ic, 20)), h('strong', {}, t), h('span', {}, d))))),

      h('section', { class: 'wrap band', id: 'marks', 'aria-labelledby': 'marks-title' },
        photo('hero.jpg', 'Students working together at a library table with a laptop and handwritten notes', 'r-21x9', 2100, 900),
        h('div', { class: 'stories' },
          h('div', { class: 'story' },
            marksVisual(),
            h('div', {},
              h('h2', { id: 'marks-title' }, 'A final mark appears only when it is complete'),
              h('p', {}, 'While an exam is still unmarked, the course reads “In progress”. No student has to wonder whether a half-finished number is their real result.'),
              h('p', {}, 'Change a mark or a weight and the affected grades are worked out again. Weights for a course can never add up to more than 100%.'))),
          h('div', { class: 'story flip' },
            enrolVisual(),
            h('div', {},
              h('h2', {}, 'Lecturers enrol their own classes'),
              h('p', {}, 'Type or paste student numbers into a course you teach, or tick students from your other classes. Each number gets its own answer, so one typo does not hold up the rest.'),
              h('p', {}, 'Removing a student from a course is left to an administrator.'))),
          h('div', { class: 'story', id: 'privacy' },
            privacyVisual(),
            h('div', {},
              h('h2', {}, 'Each person sees their part of the record'),
              h('p', {}, 'Students see their own courses and marks. Lecturers see the students in the courses they teach, without phone numbers, dates of birth, gender or home addresses.'),
              h('p', {}, 'Changing or resetting a password signs that account out everywhere it was open.'))),
          h('div', { class: 'story flip' },
            h('div', { class: 'visual' },
              photo('script-detail.jpg', 'Close view of a hand marking a printed test with a red pen', 'r-3x2', 1500, 1000),
              h('div', { class: 'visual-cards' }, h('div', { class: 'demo' }, h('ol', { class: 'steps' }, STEPS.map((t) => h('li', {}, h('span', {}, t))))))),
            h('div', {},
              h('h2', {}, 'Set up in the order an institution works'),
              h('p', {}, 'An administrator builds the structure and the accounts. Lecturers then take over their courses: class list, assessments and marks.'))))),

      h('section', { class: 'roles band', id: 'roles', 'aria-labelledby': 'roles-title' }, h('div', { class: 'wrap' },
        h('h2', { id: 'roles-title' }, 'What you see when you sign in'), tablist, panels)),

      h('section', { class: 'wrap band faq', id: 'questions', 'aria-labelledby': 'questions-title' },
        h('div', {}, h('h2', { id: 'questions-title' }, 'Before you sign in'), h('p', { class: 'lede' }, 'Including what Veltrix does not do.')),
        h('div', { class: 'faq-list' }, QUESTIONS.map(([q, a]) => h('details', {}, h('summary', {}, q), h('p', {}, a))))),

      h('section', { class: 'closing-band', 'aria-labelledby': 'closing-title' }, h('div', { class: 'wrap band closing' },
        h('div', {},
          h('h2', { id: 'closing-title' }, 'Got your sign-in details?'),
          h('p', {}, 'Use the username and temporary password your administrator gave you. You will choose your own password straight away.'),
          h('a', { class: 'btn large', href: '#/signin' }, 'Sign in')),
        photo('builder.jpg', 'A developer at a kitchen table testing the system on a laptop, with sketches of screens nearby', 'r-4x3', 1600, 1200)))),

    h('footer', { class: 'site-footer' }, h('div', { class: 'wrap' },
      h('div', {}, wordmark({ height: 84, variant: 'full' }), h('p', {}, 'Student records for courses, assessments and results.')),
      h('div', {}, h('h2', {}, 'This page'), h('ul', {}, NAV_LINKS.map(([href, label]) => h('li', {}, h('a', { href }, label))))),
      h('div', {}, h('h2', {}, 'Account'), h('ul', {}, h('li', {}, h('a', { href: '/apply.html' }, 'Apply for admission')), h('li', {}, h('a', { href: '#/signin' }, 'Sign in')))),
      h('div', {}, h('h2', {}, 'Project'), h('ul', {}, h('li', {}, h('a', { href: REPO, rel: 'noopener' }, 'Source code on GitHub')))))));
}
