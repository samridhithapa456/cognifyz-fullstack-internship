# Task 2 - Inline Styles, Basic Interaction and Server-Side Validation
Cognifyz Technologies - Full Stack Development Internship (Level 1: Beginner)

## Run it
```
npm install
npm start
```
Open http://localhost:3000

## What it covers
1. More complex form: text, email, tel, number, dropdown, radios, checkboxes, textarea, terms checkbox
2. Inline JavaScript client-side validation (script inside views/form.ejs, error styling via inline styles)
3. Server-side validation: `validate()` in server.js repeats every rule; invalid data is sent back with errors and the user's input kept
4. Valid data stored in temporary server-side storage (an in-memory array); list at /registrations

## Interactions
- Live validation on blur/change, clears as soon as the field is fixed
- "Other" workshop reveals an extra field
- Live character counter on the message box
- Submit button locks after a valid submit

## Testing server-side validation
Tick "Demo only: turn off browser checks" at the bottom of the form, then submit bad data.
