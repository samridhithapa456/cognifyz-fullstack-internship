# Task 4 - Complex Form Validation, Dynamic DOM Manipulation and Client-Side Routing
Cognifyz Technologies - Full Stack Development Internship (Level 2: Intermediate)

## Run it
```
npm install
npm start
```
Open http://localhost:3003  (or double-click index.html)

Run the validation tests: `npm test`

## Task steps covered
1. **Complex form validation** (`js/validators.js`, `#/signup`)
   - password strength meter and live checklist, show/hide, confirm match
   - password must not be a common password or contain the username or email name
   - username rules and reserved names, email format, date of birth (16+, not in the future)
   - validation starts when a field is left, then updates live; the submit focuses the first error
2. **Dynamic DOM updates** (`js/views.js`, `#/habits`)
   - add, tick, delete and filter habits; progress bar, counts and empty states update instantly
   - list items are built with createElement/textContent (never innerHTML) so typed text can't run as HTML
3. **Client-side routing** (`js/router.js`)
   - hash routes `#/`, `#/signup`, `#/habits`, plus a not-found page
   - route guards (habits needs an account; sign-up redirects if you already have one)
   - back and forward buttons work, no page reloads, focus moves to the new heading

## Files
index.html        shell + one <template> per view
css/style.css     styling
js/validators.js  pure validation functions (tested in Node)
js/router.js      the router
js/views.js       what each view does after it is mounted
js/app.js         storage, navigation state, routes
test/             validator tests

## Notes
- Profile and habits are saved in localStorage. The password is never saved.
- Sign out clears the saved demo data.
- This is front-end validation only. A real app must repeat these checks on the server (as in Task 2).
