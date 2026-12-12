# ATLAS front-end redesign

The brief's blanks, filled in from the code:

| Field | Value used |
| --- | --- |
| Brand | ATLAS (the name already in the app) |
| Industry | Student records for higher education |
| Audience | Students, lecturers and administrators of one institution |
| Goal | Explain the product to a first-time visitor, make marks easy to trust, replace the decorative look |
| Stack | Plain HTML, CSS and JavaScript served by Spring Boot |

**Why not Next.js, Tailwind or shadcn.** The app has no build step, the Dockerfile only runs Maven, and the
content security policy allows scripts from the app itself. Adding a Node toolchain would change how you
deploy for no visible gain. The brief's aims are met natively: CSS variables for tokens, `<dialog>` and
`<details>` for accessible primitives, an ARIA tab pattern, CSS transitions for motion, and the existing
inline form validation.

---

## Phase 1: Strategy

### Diagnosis

| Problem (previous front end and typical portals) | What changed |
| --- | --- |
| Visitors landed on a sign-in form with no explanation | A public front page, with sign-in one click away |
| Decoration stood in for content: rings, sparks, a tilted icon tile, a large greeting banner | Removed. Dashboards now start with figures and work to do |
| Vague copy ("Your institution, connected") | Plain statements that can be checked against the code |
| Students cannot see why a final mark is what it is, or why it is missing | A working mark sheet that applies the real grading rules |
| Courses as large identical cards | A ruled register: code, name, progress, result |

A real bug was also fixed: saving an assessment or marks ended in `reload is not defined`.

### Sitemap

Primary navigation (four links and one button):

```
How marks work · Who it's for · Privacy · Questions · [Sign in]
```

```
/            Front page (signed out)
/#/signin    Sign in → first-time password change
/#/          Dashboard for your role
  Administrator: Students, Lecturers, Courses, Programmes, Departments, Enrolments, Grades
  Lecturer:      My courses, My students, Marks
  Student:       My courses, My grades
  All:           Account
```

Footer: this page (the four links), account (sign in), project (source code).

### User journey

1. A new student gets a student number and temporary password from an administrator.
2. They open the site, try the mark sheet if curious, and choose **Sign in**.
3. They replace the temporary password.
4. The dashboard shows their courses, marks and credits passed.
5. A course page shows each assessment, its weight and their mark.

---

## Phase 2: Art direction

### Idea

The mark sheet. Ruled lines, blue ink for what you can act on, a highlighter for the number that matters,
and a grade circled as it would be on a marked script. The one animation is the highlighter stroke under
the final mark.

### Colour

All text pairs meet WCAG AA (4.5:1); control borders meet 3:1.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--bg` | `#f1f4f5` | `#0f171e` | Page |
| `--surface` | `#ffffff` | `#17222b` | Sheets, tables, dialogs |
| `--surface-2` | `#e7ecee` | `#1f2d37` | Tracks, avatars |
| `--text` | `#132430` | `#e9eff2` | Body and headings (14.4:1 light, 15.6:1 dark) |
| `--text-2` | `#465762` | `#b4c3cc` | Supporting text |
| `--line` | `#d3dce0` | `#2b3c48` | Hairlines |
| `--line-strong` | `#74858f` | `#66798a` | Input borders |
| `--accent` | `#1b4fa8` | `#94bcfb` | Ballpoint blue: actions, links |
| `--mark` | `#ffe266` | `#f0d04a` | Highlighter, used sparingly |
| `--danger` | `#a81f16` | `#ff978b` | Red pen: fails, destructive actions |
| `--warn` | `#7d4e00` | `#f0b75c` | Grade D, suspended |

### Type

| Role | Family | Weights |
| --- | --- | --- |
| Display | Schibsted Grotesk | 700, 800 |
| Body | Atkinson Hyperlegible Next | 400, 600, 700 |
| Mono | Atkinson Hyperlegible Mono | 400, 700 |

Atkinson Hyperlegible was designed to keep similar characters apart (0 and O, 1 and l), which matters for
student numbers and temporary passwords. All three are self-hosted under the SIL Open Font License.

| Style | Size | Line height | Letter spacing |
| --- | --- | --- | --- |
| Display | `clamp(2.5rem, 1.5rem + 3.4vw, 4rem)` | 1.02 | -0.028em |
| Section heading | `clamp(1.875rem, 1.4rem + 2vw, 3rem)` | 1.1 | -0.018em |
| Subheading | `clamp(1.25rem, 1.15rem + .45vw, 1.5rem)` | 1.15 | -0.018em |
| Lead | `clamp(1.125rem, 1.04rem + .4vw, 1.3125rem)` | 1.55 | 0 |
| Body (site) | `clamp(1rem, .96rem + .2vw, 1.125rem)` | 1.6 | 0 |
| Body (app) | `.9375rem` | 1.5 | 0 |

### Photography

Documentary, not staged: natural daylight, people busy with something, camera at the distance of a friend
across the table, true skin texture, muted colour with cool paper whites, light natural grain.
South African campus settings.

Save each file in `src/main/resources/static/css/photos/` with the exact name below. Until a file exists it
takes no space. Add `?slots` to the address (`http://localhost:8080/?slots`) to see where each one goes.
Export as JPEG at about the size given, under 300 KB.

**Add this to every prompt as the rejection list:**

> Avoid: stock-photo staging, posed group smiles, people looking at the camera, studio rim lighting, HDR,
> plastic skin, shallow-focus glow, floating holograms or screens, readable fake text or logos, extra or
> distorted fingers, theatrical hand gestures, purple or neon colour casts.

**1. Hero: `hero.jpg` (21:9, 2100×900)**

> Candid documentary photograph of three university students in Durban working at a long wooden library
> table: one typing on a plain unbranded laptop, one writing in a ruled notebook, one leaning over to read.
> Mid-morning side light from tall windows, humid coastal brightness, green leaves outside. Unposed,
> mid-conversation expressions. Shot at 35mm, f/4, from seated eye level across the table, wide frame with
> quiet space at the top. Muted natural colour, cool whites, fine film grain.

**2. Process: `marking.jpg` (4:3, 1600×1200)**

> Candid photograph of a lecturer in their forties marking printed test scripts at a cluttered office desk,
> red pen in hand, an open laptop beside the pile, reading glasses pushed up, concentrating and slightly
> tired. Late-afternoon daylight through blinds from the left. 50mm, f/2.8, companion distance from the
> side of the desk. Real paper texture, coffee mug ring, warm skin against cool paper, natural grain.

**3. Developer at work: `builder.jpg` (4:3, 1600×1200)**

> Use a real photograph of yourself. It is the one image on the page that claims to show who built this.
> Direction: at a kitchen or study table with the app open on a laptop, a few hand-drawn screen sketches
> nearby, looking at the work and not the camera. Window light from one side, no flash, 35–50mm
> equivalent (the 1x or 2x phone lens), taken from slightly to one side.

**4. Real-world context: `student-phone.jpg` (4:5, 1200×1500)**

> Candid vertical photograph of a student sitting on a shaded concrete bench on a South African campus,
> backpack at their side, reading their phone with a small, private, relieved half-smile. Screen facing
> away from the camera. Open shade with bright background, soft fill from pale paving. 85mm, f/2.8,
> from a few steps away, unaware of the camera. Natural colour, gentle grain.

**5. Detail: `script-detail.jpg` (3:2, 1500×1000)**

> Close editorial photograph of a hand holding a red pen over a printed test page, a circled score and
> margin ticks visible but no legible words, a yellow highlighter lying beside it. Raking morning window
> light showing paper fibres and pen indentations. 100mm macro, f/4, from the marker's shoulder. Relaxed
> natural grip, true-to-life texture, subdued colour.

Generated people are illustrations. Do not caption them as your students or staff.

### Graphic and interface guidelines

- **Ruled sheets.** A 2px ink rule on top and hairlines inside. No drop shadows except on menus and dialogs.
- **Figures.** The overview is one ruled line of numbers, not separate tiles.
- **Grades.** A circle around the letter; the letter carries the meaning, colour only supports it.
- **Charts.** Flat bars on a baseline, value written above or beside each.
- **Interface previews.** Built from the app's own table styles, labelled as made-up data.
- **Icons.** The app's existing inline set: one stroke weight (1.75), no added library.

---

## Phase 3: Copy

**Navigation:** ATLAS · How marks work · Who it's for · Privacy · Questions · Sign in

**Hero**
- Headline: See how every final mark adds up.
- Sub: ATLAS keeps courses, assessments and results for one institution. Lecturers enter the marks, the
  system does the weighting, and each student sees their own result.
- Primary: Sign in. Secondary: See what each role gets.
- Showcase: the mark sheet for an example course (Assignment 1 20%, Semester test 30%, Exam 50%), with
  `hero.jpg` below the facts strip.

**Facts strip** (there are no testimonials, because there are none to quote)
- **No public sign-up.** An administrator creates every account.
- **No default password.** Temporary passwords are shown once, then replaced at first sign-in.
- **Guessing is slowed down.** Five wrong passwords pause sign-in for 15 minutes.
- **Teaching is scoped.** Lecturers reach students and marks only in their own courses.

**A final mark appears only when it is complete**
While an exam is still unmarked, the course reads "In progress". No student has to wonder whether a
half-finished number is their real result. Change a mark or a weight and the affected grades are worked out
again. Weights for a course can never add up to more than 100%.

**Each person sees their part of the record**
Students see their own courses and marks. Lecturers see the students in the courses they teach, without
phone numbers, dates of birth, gender or home addresses. Changing or resetting a password signs that account
out everywhere it was open.

**Set up in the order an institution works**
1. Add departments and programmes 2. Add the courses 3. Add lecturers and students
4. Assign courses and enrol students 5. Set assessments and enter marks

**What you see when you sign in**

| Tab | Heading | Text |
| --- | --- | --- |
| Students | Your courses and your results | Sign in with your student number. You see your own record and nobody else's. |
| Lecturers | The courses you teach, and what still needs marking | Sign in with your email address. Your dashboard starts with the students who are waiting for a mark. |
| Administrators | People and academic structure | You create the records everyone else works from, and the accounts they sign in with. |

**Before you sign in** (including what ATLAS does not do)

- **How do I get an account?** Ask your institution's administrator. They create it and give you a username
  and a temporary password. There is no sign-up form.
- **What is my username?** Students use their student number. Lecturers use their email address.
- **I forgot my password. What now?** Ask an administrator to reset it. You get a new temporary password and
  choose your own when you sign in. There is no reset-by-email.
- **Why is my final mark still "In progress"?** The course weights must add up to 100% and every assessment
  must have a mark for you.
- **What do the letter grades mean?** A is 75% and up, B 70 to 74, C 60 to 69, D 50 to 59, F below 50.
- **Can I submit assignments or read announcements here?** No. ATLAS keeps records. It does not host
  learning material, submissions, messages or notifications.
- **Does it work on a phone?** Yes. It runs in the browser. Closing the tab signs you out.

**Closing:** Got your sign-in details? Use the username and temporary password your administrator gave you.
You will choose your own password straight away. **Sign in**

**Footer:** Student records for courses, assessments and results. Source code on GitHub.

---

## Phase 4: Implementation

| File | Contents |
| --- | --- |
| `css/tokens.css` | Fonts, colour, type and spacing variables, light and dark |
| `css/components.css` | Buttons, forms, tables, dialogs, charts, states |
| `css/layout.css` | App shell, sign-in, dashboards, course pages |
| `css/site.css` | Front page |
| `js/views/landing.js` | Front page, mark sheet, role tabs, mobile drawer |

Included: `header`, `nav`, `main`, `section` and `footer` landmarks; visible focus rings; a mobile drawer on
the front page and in the app; alt text and fixed aspect ratios for photos; reduced-motion support; a skip
link that now moves focus without changing the page.

The mark sheet repeats the rules in `GradeServiceImpl`. If you change grade boundaries there, change
`letterFor` in `js/dom.js` too.

### How it was checked

The interface was driven in Chromium against a small stand-in for the API with made-up data, because Maven
Central was not reachable and the Spring Boot server could not be built. No Java, SQL or configuration under
`src/main/java` or `application.properties` changed. **Run it once against your real database before merging.**
