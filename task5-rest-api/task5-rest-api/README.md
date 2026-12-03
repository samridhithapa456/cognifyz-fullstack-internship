# Task 5 - API Integration and Front-End Interaction
Cognifyz Technologies - Full Stack Development Internship (Level 3: Advanced)

## Run it
```
npm install
npm start
```
Open http://localhost:3004

Run the tests: `npm test`

## The API (resource: habits)
| Method | URL | What it does | Success |
|---|---|---|---|
| GET | /api/habits | List habits. Optional `?status=all\|active\|done` and `?search=text` | 200 |
| GET | /api/habits/:id | Read one habit | 200 |
| POST | /api/habits | Create. Body: `{ "text": "Stretch" }` | 201 + Location header |
| PUT | /api/habits/:id | Replace. Body needs `text` and `done` | 200 |
| PATCH | /api/habits/:id | Change some fields. Body: `{ "done": true }` | 200 |
| DELETE | /api/habits/:id | Delete | 204 (no body) |

Errors are JSON: `{ "error": { "message": "..." } }` with 400 (bad input), 404 (not found) or 409 (duplicate).

## Task steps covered
1. RESTful endpoints for CRUD: `routes/habits.js` (HTTP) and `store.js` (rules)
2. Front-end interface that uses your own API: `public/`
3. Fetch and display data from the API: `load()` in `public/app.js`; filters and search are query parameters on the GET request

## Try it from the command line
```
curl http://localhost:3004/api/habits
curl -X POST http://localhost:3004/api/habits -H "Content-Type: application/json" -d "{\"text\":\"Stretch\"}"
```

## Notes
- Data lives in memory, so it resets when the server restarts. Task 6 replaces this with a database.
- The "API calls" panel on the page shows every request and response, which is handy for a demo video.
