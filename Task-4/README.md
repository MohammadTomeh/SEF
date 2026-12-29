# Task 4 - Personal Expense Tracker API

A RESTful Node.js, Express and MongoDB API that authenticates users and protects each user's own expenses.

## Setup
1. Install Node.js 20+ and start a local MongoDB server.
2. Run `npm ci` in the project folder.
3. Copy `.env.example` to `.env` and change JWT_SECRET to a long random string.
4. Run `npm start`. The API will listen at http://localhost:3000.

## Endpoints
For protected routes include `Authorization: Bearer <token>` in Postman/Thunder Client. Send body as JSON.

| Method | Path | Auth | Body / result |
| --- | --- | --- | --- |
| POST | /users | No | username, email, password; optional age, monthlyBudget; returns user + token |
| POST | /login | No | email, password; returns user + token |
| GET | /profile | Yes | sanitized current user |
| PATCH | /profile | Yes | username, age, monthlyBudget, password only |
| DELETE | /profile | Yes | deletes own profile and expenses |
| DELETE | /logout | Yes | invalidates current token only |
| DELETE | /logoutAll | Yes | invalidates all current user's tokens |
| POST | /expenses | Yes | title, amount, category, optional notes, isPaid |
| GET | /expenses | Yes | own expenses |
| GET | /expenses/:id | Yes | own expense or 404 |
| PATCH | /expenses/:id | Yes | editable expense fields only |
| DELETE | /expenses/:id | Yes | deletes own expense or 404 |

Sample signup JSON: `{"username":"Mohammad","email":"mohammad@example.com","password":"Expense1!"}`

Sample expense JSON: `{"title":"Lunch","amount":25,"category":"food","notes":"Campus","isPaid":true}`

Password validation requires 8+ characters with upper/lowercase, number and one of !@#$%^&*. Bcrypt hashes passwords before saving (72-byte input maximum). User JSON never exposes the password or stored tokens; signup/login explicitly returns the newly generated token. JWTs are distinct per login. Ownership is always derived from the authenticated user, not from a supplied owner value.

## Tests
Run `npm test` for three passing model/security/HTTP smoke checks with storage stubs. Run `npm run test:integration` for the full checklist against an isolated real MongoDB instance through mongodb-memory-server. First run may download a MongoDB binary. In the cloud environment the MongoDB binary could not start due to system restrictions, so the real database integration suite remains to be executed locally; it is not claimed as passing.
