# Task 6 - Database Integration and User Authentication
Cognifyz Technologies - Full Stack Development Internship (Level 3: Advanced)

## Run it
Needs Node 22.13 or newer.
```
npm install
npm start
```
Open http://localhost:3005

Optional: keep sign-ins across restarts by setting a secret first (PowerShell):
```
$env:JWT_SECRET="put-a-long-random-string-here"; npm start
```
Run the tests: `npm test`

## Database
SQLite, using the module built into Node (`node:sqlite`). Nothing to install: the database is the single file `data/app.db`,
created on first run. All SQL is in `models.js` and the schema is in `db.js`, so moving to MySQL or MongoDB only means
rewriting those two files.

| Table | Columns |
|---|---|
| users | id, name, email (unique, case-insensitive), password_hash, created_at |
| habits | id, user_id (foreign key to users, deleted with the user), text, done, created_at, updated_at; the same text can't repeat within one user |

## API
| Method | URL | Needs token | Notes |
|---|---|---|---|
| POST | /api/auth/register | no | `{ name, email, password }` returns 201 with `{ token, user }` |
| POST | /api/auth/login | no | `{ email, password }` returns `{ token, user }` |
| GET | /api/auth/me | yes | the signed-in user |
| GET | /api/habits | yes | `?status=all\|active\|done` and `?search=` |
| GET | /api/habits/:id | yes | |
| POST | /api/habits | yes | `{ text }` returns 201 |
| PUT | /api/habits/:id | yes | `{ text, done }` |
| PATCH | /api/habits/:id | yes | `{ text }` and/or `{ done }` |
| DELETE | /api/habits/:id | yes | returns 204 |

Send the token as `Authorization: Bearer <token>`.

## Task steps covered
1. **Database for storing and retrieving data**: `db.js`, `models.js`
2. **User authentication on the server**: `routes/auth.js` (register, login), `middleware/auth.js` (JWT check)
3. **Secure endpoints with authorization checks**:
   - `/api/habits` is mounted behind `requireAuth` in `server.js`, so no valid token means 401
   - every habit query includes `AND user_id = ?`, so users can only reach their own data (someone else's id gives 404)

## Security choices (good things to explain)
- Passwords are hashed with bcrypt (salted and slow). The plain password is never stored or logged, and no response includes the hash.
- Login says "Invalid email or password" for both an unknown email and a wrong password, and takes similar time for both.
- Tokens are signed JWTs that expire after 2 hours. The algorithm is pinned to HS256 when verifying.
- Every SQL query uses `?` placeholders, so input can't change the query (SQL injection).
- The user is looked up in the database on every request, so deleting an account stops its token working.
- API responses send `Cache-Control: no-store`, and the server sends basic security headers.
- The front end builds the page with `textContent`, never `innerHTML`.

## Known limits (not required for this task)
- Signing out only forgets the token in the browser. A JWT can't be revoked before it expires unless the server keeps a block list.
- The token is kept in localStorage, which any script injected into the page could read. HttpOnly cookies are the safer alternative, but need CSRF protection.
- No rate limiting on login, so passwords could be guessed repeatedly. Task 7 covers rate limiting.
- No HTTPS here. A real deployment must use it, or tokens and passwords travel in clear text.

## Try it with two accounts
Create account A and add some habits. Sign out and create account B. B's list is empty, and A's habits never appear.
