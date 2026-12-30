import {h,icon} from './dom.js';import {api} from './api.js';import {logo} from './logo.js';
const root=document.getElementById('application-root');
const field=(name,label,type='text',opts={})=>{const control=type==='textarea'?h('textarea',{name, maxlength:opts.maxlength||2000,required:!!opts.required,rows:5}):h('input',{name,type,required:!!opts.required,maxlength:opts.maxlength,min:opts.min,max:opts.max,autocomplete:opts.autocomplete});control.id='application-'+name;return h('div',{class:'application-field'+(opts.full?' full':'')},h('label',{for:control.id},label),control);};
async function render(){
root.replaceChildren(h('div',{class:'application-wrap'},
h('header',{class:'application-top'},h('a',{href:'/'},logo({height:46})),h('a',{href:'/#/signin'},'Sign in')),
h('section',{class:'application-intro'},h('span',{class:'eyebrow'},'Admissions'),h('h1',{},'Start your application.'),h('p',{},'Tell us about yourself and the programme you would like to study. Your application will be reviewed before a student account is created.')),
h('form',{class:'application-form',id:'student-application'},
h('h2',{},'Personal details'),
h('div',{class:'application-fields'},
field('firstName','First name','text',{required:true,maxlength:80,autocomplete:'given-name'}),
field('lastName','Last name','text',{required:true,maxlength:80,autocomplete:'family-name'}),
field('email','Email address','email',{required:true,maxlength:150,autocomplete:'email'}),
field('phone','Phone number','tel',{maxlength:30,autocomplete:'tel'}),
field('dateOfBirth','Date of birth','date'),field('gender','Gender (optional)'),
field('address','Residential address','text',{maxlength:250,full:true,autocomplete:'street-address'}),
h('div',{class:'application-field'},h('label',{for:'application-programId'},'Programme'),h('select',{id:'application-programId',name:'programId',required:true},h('option',{value:''},'Loading programmes…'))),
field('intendedYearLevel','Year of study','number',{required:true,min:1,max:10}),
field('personalStatement','Why would you like to join this programme? (optional)','textarea',{maxlength:2000,full:true})),
h('div',{class:'application-actions'},h('p',{class:'application-help'},'Submitting an application does not create a student account or guarantee admission.'),h('button',{class:'btn',type:'submit'},'Submit application',icon('arrow-right',16))),
h('div',{id:'application-feedback','aria-live':'polite'}))));
const form=document.getElementById('student-application'),select=form.elements.programId;
try{const programmes=await api('/programs');select.replaceChildren(h('option',{value:''},'Choose a programme'),...programmes.map(p=>h('option',{value:p.programId},p.programName)));}catch(e){select.replaceChildren(h('option',{value:''},'Programmes could not be loaded'));}
form.addEventListener('submit',async event=>{event.preventDefault();const button=form.querySelector('button[type=submit]'),feedback=document.getElementById('application-feedback'),values=Object.fromEntries(new FormData(form).entries());values.programId=Number(values.programId);values.intendedYearLevel=Number(values.intendedYearLevel);for(const key of ['dateOfBirth','phone','gender','address','personalStatement'])if(!values[key])values[key]=null;button.disabled=true;button.textContent='Submitting…';feedback.replaceChildren();try{const result=await api('/applications',{method:'POST',body:values});form.replaceChildren(h('div',{class:'application-status'},h('span',{class:'eyebrow'},'Application received'),h('h2',{},'Thank you, '+result.firstName+'.'),h('p',{},'Your application has been submitted for review. Keep this reference number:'),h('strong',{},result.referenceNumber),h('p',{},'The admissions team will review your details. No student account has been created yet.')));}catch(error){feedback.replaceChildren(h('p',{class:'application-error'},error.message));button.disabled=false;button.textContent='Submit application';}});}
render();