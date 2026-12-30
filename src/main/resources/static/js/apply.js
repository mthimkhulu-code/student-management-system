import { h, icon } from './dom.js';
import { api } from './api.js';
import { logo } from './logo.js';

const root = document.getElementById('application-root');

function field(name, label, type = 'text', options = {}) {
  const control = type === 'textarea'
    ? h('textarea', { name, rows: 5, maxlength: options.maxlength || 2000, required: !!options.required })
    : h('input', { name, type, required: !!options.required, maxlength: options.maxlength, min: options.min, max: options.max, autocomplete: options.autocomplete });
  control.id = 'application-' + name;
  return h('div', { class: 'application-field' + (options.full ? ' full' : '') }, h('label', { for: control.id }, label), control);
}

function matricSection() {
  const rows = h('div', { class: 'matric-result-list' });
  const addRow = () => {
    const subject = h('input', { name: 'matricSubject', required: true, maxlength: 100, placeholder: 'e.g. Mathematics' });
    const mark = h('input', { name: 'matricMark', type: 'number', required: true, min: 0, max: 100, step: '0.1', placeholder: '0–100' });
    const remove = h('button', { type: 'button', class: 'btn secondary small' }, icon('x', 15), 'Remove');
    const row = h('div', { class: 'matric-result-row' },
      h('div', { class: 'application-field' }, h('label', {}, 'Subject'), subject),
      h('div', { class: 'application-field' }, h('label', {}, 'Mark (%)'), mark), remove);
    remove.addEventListener('click', () => {
      if (rows.children.length === 1) { subject.value = ''; mark.value = ''; subject.focus(); }
      else row.remove();
    });
    rows.append(row);
  };
  addRow();
  const add = h('button', { type: 'button', class: 'btn secondary' }, icon('plus', 16), 'Add another subject');
  add.addEventListener('click', () => {
    if (rows.children.length >= 20) return;
    addRow();
    rows.lastElementChild.querySelector('input').focus();
  });
  return h('section', { class: 'matric-section' },
    h('div', { class: 'matric-heading' }, h('div', {},
      h('h2', {}, 'Matric results'),
      h('p', {}, 'Enter every subject on your matric certificate and the percentage mark you achieved.')),
      h('span', { class: 'matric-count' }, 'Up to 20 subjects')),
    rows, add,
    h('p', { class: 'application-help' }, 'Marks must be between 0 and 100. Add at least one subject.'));
}

async function render() {
  root.replaceChildren(h('div', { class: 'application-wrap' },
    h('header', { class: 'application-top' }, h('a', { href: '/' }, logo({ height: 46 })),
      h('a', { href: '/#/signin' }, 'Already have an account? Sign in')),
    h('section', { class: 'application-intro' },
      h('span', { class: 'eyebrow' }, 'Admissions'),
      h('h1', {}, 'Apply for admission.'),
      h('p', {}, 'Complete your details and provide your matric subject results. Your application will be reviewed before a student account is created.')),
    h('form', { class: 'application-form', id: 'student-application' },
      h('div', { class: 'form-section-heading' }, h('span', {}, '01'), h('h2', {}, 'Personal details')),
      h('div', { class: 'application-fields' },
        field('firstName', 'First name', 'text', { required: true, maxlength: 80, autocomplete: 'given-name' }),
        field('lastName', 'Last name', 'text', { required: true, maxlength: 80, autocomplete: 'family-name' }),
        field('email', 'Email address', 'email', { required: true, maxlength: 150, autocomplete: 'email' }),
        field('phone', 'Phone number', 'tel', { maxlength: 30, autocomplete: 'tel' }),
        field('dateOfBirth', 'Date of birth', 'date'),
        field('gender', 'Gender (optional)'),
        field('address', 'Residential address', 'text', { maxlength: 250, full: true, autocomplete: 'street-address' }),
        h('div', { class: 'application-field' }, h('label', { for: 'application-programId' }, 'Programme'),
          h('select', { id: 'application-programId', name: 'programId', required: true }, h('option', { value: '' }, 'Loading programmes…'))),
        field('intendedYearLevel', 'Year of study', 'number', { required: true, min: 1, max: 10 })),
      matricSection(),
      h('section', { class: 'application-extra' }, h('h2', {}, 'Personal statement (optional)'),
        field('personalStatement', 'Why would you like to join this programme?', 'textarea', { maxlength: 2000, full: true })),
      h('div', { class: 'application-actions' },
        h('p', { class: 'application-help' }, 'Submitting an application does not create a student account or guarantee admission.'),
        h('button', { class: 'btn', type: 'submit' }, 'Submit application', icon('arrow-right', 16))),
      h('div', { id: 'application-feedback', 'aria-live': 'polite' }))));

  const form = document.getElementById('student-application');
  const select = form.elements.programId;
  try {
    const programmes = await api('/programs');
    select.replaceChildren(h('option', { value: '' }, 'Choose a programme'),
      ...programmes.map((p) => h('option', { value: p.programId }, p.programName)));
  } catch (error) {
    select.replaceChildren(h('option', { value: '' }, 'Programmes could not be loaded'));
    document.getElementById('application-feedback').append(
      h('p', { class: 'application-error' }, 'We could not load the available programmes. Refresh the page or contact admissions.'));
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = form.querySelector('button[type=submit]');
    const feedback = document.getElementById('application-feedback');
    const values = Object.fromEntries(new FormData(form).entries());
    const matricResults = [...form.querySelectorAll('.matric-result-row')].map((row) => ({
      subjectName: row.querySelector('[name=matricSubject]').value.trim(),
      mark: Number(row.querySelector('[name=matricMark]').value),
    }));
    delete values.matricSubject;
    delete values.matricMark;
    values.programId = Number(values.programId);
    values.intendedYearLevel = Number(values.intendedYearLevel);
    values.matricResults = matricResults;
    for (const key of ['dateOfBirth', 'phone', 'gender', 'address', 'personalStatement']) {
      if (!values[key]) values[key] = null;
    }

    button.disabled = true;
    button.textContent = 'Submitting…';
    feedback.replaceChildren();
    try {
      const result = await api('/applications', { method: 'POST', body: values });
      form.replaceChildren(h('div', { class: 'application-status' },
        h('span', { class: 'eyebrow' }, 'Application received'),
        h('h2', {}, 'Thank you, ' + result.firstName + '.'),
        h('p', {}, 'Your application has been submitted. Keep this reference number:'),
        h('strong', {}, result.referenceNumber),
        h('p', {}, 'The admissions team will review your details and matric results. No student account has been created yet.')));
    } catch (error) {
      feedback.replaceChildren(h('p', { class: 'application-error' }, error.message));
      button.disabled = false;
      button.textContent = 'Submit application';
    }
  });
}

render();
