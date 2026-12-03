// Task 1: HTML Structure and Basic Server Interaction
// Express server + EJS server-side rendering + form submission endpoints

const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// --- Setup -------------------------------------------------------------
app.set('view engine', 'ejs');                       // use EJS for server-side rendering
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: true }));      // parse <form> POST bodies
app.use(express.static(path.join(__dirname, 'public'))); // serve style.css

// Temporary in-memory storage (resets when the server restarts)
const submissions = [];

// Options are defined on the server and rendered into the form by EJS
const courses = ['Web Development', 'Data Science', 'Machine Learning', 'Cyber Security'];

// --- Routes ------------------------------------------------------------

// 1) Show the form
app.get('/', (req, res) => {
  res.render('index', { courses });
});

// 2) Handle the form submission
app.post('/submit', (req, res) => {
  const { name, email, course, mode, interests, message } = req.body;

  const entry = {
    id: submissions.length + 1,
    name,
    email,
    course,
    mode,
    // a single checkbox arrives as a string, several as an array, none as undefined
    interests: [].concat(interests || []),
    message,
    submittedAt: new Date().toLocaleString()
  };

  submissions.push(entry);
  res.render('success', { entry });
});

// 3) List everything submitted so far
app.get('/submissions', (req, res) => {
  res.render('submissions', { submissions });
});

// 404 for anything else
app.use((req, res) => {
  res.status(404).send('Page not found');
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
