// Task 2: Inline Styles, Basic Interaction, and Server-Side Validation
// - Browser validation lives inline in views/form.ejs (<script> + inline styles)
// - This file repeats every rule on the server, because browser checks can be bypassed
// - Valid data is kept in temporary in-memory storage (resets on restart)

const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// --- Temporary storage -------------------------------------------------
const registrations = [];

// --- Allowed values (also used to build the form) ----------------------
const workshops = ['Web Development', 'Data Science', 'Machine Learning', 'Cyber Security', 'Other'];
const sessions = ['Morning', 'Afternoon', 'Evening'];
const skillOptions = ['HTML/CSS', 'JavaScript', 'Python', 'SQL'];

function emptyData() {
  return { name: '', email: '', phone: '', age: '', workshop: '', otherWorkshop: '',
           session: '', skills: [], bio: '', terms: false };
}

// --- Server-side validation --------------------------------------------
function validate(body) {
  const errors = {};

  // Clean the raw input first
  const data = {
    name: (body.name || '').trim(),
    email: (body.email || '').trim().toLowerCase(),
    phone: (body.phone || '').trim(),
    age: (body.age || '').trim(),
    workshop: body.workshop || '',
    otherWorkshop: (body.otherWorkshop || '').trim(),
    session: body.session || '',
    skills: [].concat(body.skills || []).filter(s => skillOptions.includes(s)),
    bio: (body.bio || '').trim(),
    terms: body.terms === 'on'
  };

  if (!data.name) errors.name = 'Enter your full name.';
  else if (!/^[A-Za-z][A-Za-z .'-]{1,49}$/.test(data.name))
    errors.name = 'Use 2-50 letters. Spaces, dots, hyphens and apostrophes are allowed.';

  if (!data.email) errors.email = 'Enter your email address.';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email))
    errors.email = 'Enter a valid email, like name@example.com.';

  if (!data.phone) errors.phone = 'Enter your mobile number.';
  else if (!/^[6-9]\d{9}$/.test(data.phone))
    errors.phone = 'Enter a 10-digit mobile number starting with 6, 7, 8 or 9.';

  const age = Number(data.age);
  if (!data.age) errors.age = 'Enter your age.';
  else if (!Number.isInteger(age) || age < 18 || age > 60)
    errors.age = 'Age must be a whole number from 18 to 60.';

  if (!workshops.includes(data.workshop)) errors.workshop = 'Choose a workshop.';
  else if (data.workshop === 'Other' &&
           (data.otherWorkshop.length < 3 || data.otherWorkshop.length > 40))
    errors.otherWorkshop = 'Tell us the topic in 3-40 characters.';

  if (!sessions.includes(data.session)) errors.session = 'Choose a session time.';

  if (data.skills.length === 0) errors.skills = 'Pick at least one skill.';

  if (data.bio.length > 200) errors.bio = 'Keep this under 200 characters.';

  if (!data.terms) errors.terms = 'You need to accept the terms to register.';

  return { data, errors };
}

// --- Routes ------------------------------------------------------------
function renderForm(res, data, errors, status = 200) {
  res.status(status).render('form', { workshops, sessions, skillOptions, data, errors });
}

app.get('/', (req, res) => renderForm(res, emptyData(), {}));

app.post('/register', (req, res) => {
  const { data, errors } = validate(req.body);

  // Duplicate check only makes sense once the email itself is valid
  if (!errors.email && registrations.some(r => r.email === data.email)) {
    errors.email = 'This email is already registered.';
  }

  if (Object.keys(errors).length > 0) {
    // Send the form back with the user's input and the error messages
    return renderForm(res, data, errors, 400);
  }

  const entry = { id: registrations.length + 1, ...data, submittedAt: new Date().toLocaleString() };
  registrations.push(entry);
  res.redirect('/success/' + entry.id);   // redirect so a refresh doesn't resubmit
});

app.get('/success/:id', (req, res) => {
  const entry = registrations.find(r => r.id === Number(req.params.id));
  if (!entry) return res.status(404).send('Registration not found');
  res.render('success', { entry });
});

app.get('/registrations', (req, res) => {
  res.render('registrations', { registrations });
});

app.use((req, res) => res.status(404).send('Page not found'));

app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
