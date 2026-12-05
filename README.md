# Coffee_Harbor_CAD

CA for Cloud Application Development module, The application is for a brand new coffee shop that has opened which brings the taste of Sydney to Dublin. The idea of this application is to help customers browse drinks and place collection orders, while giving staff a way to manage orders.

#  Current Implementation
- Customer menu: Angular page showing names, prices and availability of coffees, read from PostgreSQL through the FastAPI API. Loading/error states with a Try again button.
- Product CRUD API (`/api/products`) with validation; deleting a product archives it so it stays in order history.
- Staff login: passwords stored as Argon2 hashes (`pwdlib`), login returns a signed token that lasts 60 minutes (`PyJWT`). Creating, changing and archiving products needs that token; reading the menu stays public.
- Staff page (`/staff`): log in, add drinks, mark them available/unavailable and archive them.
- CI on every push (flake8, migrations, pytest, Vitest, Angular build) and Terraform deployment to AWS EC2.

# Technologies used
Backend: Python, FastAPI, Pydantic, SQLAlchemy, Alembic, PostgreSQL, PyJWT, pwdlib (Argon2).
Frontend: Typescript, HTML, CSS and Angular
Testing: Pytest and Vitest
Deployment: GitHub Actions, Terraform, AWS EC2, Nginx, Docker (PostgreSQL)

# Prerequisites
Python 3.13, Node.js 26, npm and PostgreSQL.

# Running locally
1. Copy `backend/.env.example` to `backend/.env` and fill in the database addresses and a `JWT_SECRET`.
2. From `backend/`: `python -m alembic upgrade head`, then create the menu and a staff login with
   `STAFF_EMAIL=you@example.com STAFF_PASSWORD=choose-one python -m app.seed`
   (or put `STAFF_EMAIL` / `STAFF_PASSWORD` in `.env`).
3. Start the API: `python -m uvicorn app.main:app --reload` (from `backend/`).
4. Start the frontend: `npm start` (from `frontend/`).

# Addresses
Application: http://localhost:4200
Staff page: http://localhost:4200/staff
Product API: http://127.0.0.1:8000/api/products
API documentation: http://127.0.0.1:8000/docs

The frontend development server forwards `/api/` requests to the FastAPI on port 8000

# Deployed staff login
The server makes its own random staff password on first boot, so it never passes through GitHub or Terraform.
Connect with EC2 Instance Connect and run `sudo cat /root/staff-login.txt`.

# Project structure
`backend/app/`: API routes, schemas, database models and login security.
`backend/tests/`: backend tests.
`frontend/`: Angular application and frontend tests.
`infra/`: Terraform and the server setup script.
