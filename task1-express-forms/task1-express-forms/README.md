# Task 1 - HTML Structure and Basic Server Interaction
Cognifyz Technologies - Full Stack Development Internship (Level 1: Beginner)

## What it does
- Serves an HTML form (rendered with EJS) with text, email, dropdown, radio, checkbox and textarea inputs
- Express endpoint `POST /submit` receives the form data and renders a confirmation page
- `GET /submissions` lists everything submitted since the server started (in-memory storage)

## Run it
```bash
npm install
npm start
```
Open http://localhost:3000

## Structure
```
server.js            Express app, routes
views/index.ejs      The form
views/success.ejs    Confirmation page
views/submissions.ejs  Table of all submissions
public/style.css     Styling
```

## Task steps covered
1. HTML structure with forms for user input - views/index.ejs
2. Simple Node.js server using Express - server.js
3. Server-side endpoints to handle form submissions - POST /submit, GET /submissions
4. Server-side rendering with EJS - every page in views/
