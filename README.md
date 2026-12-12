# Coffee_Harbor_CAD

CA for the Cloud Application Development module. The application is for a brand new coffee shop that brings the taste of Sydney to Dublin. Customers can browse drinks and place collection orders, and staff can manage the menu and see the orders.

# Current Implementation
- Customer menu with prices and availability.
- Basket: choose a size, milk, extras and quantity for each drink, then order them all together.
- `cafe_rules` library, which checks each drink's choices and works out its price.
- Staff login with hashed passwords (Argon2) and a token (JWT) that lasts 60 minutes.
- Staff page (`/staff`) to see orders, mark them ready or collected, and add, archive or change the availability of drinks.
- CI with GitHub Actions and deployment to AWS with Terraform.

# Technologies used
Frontend: Angular, TypeScript, HTML, CSS and Bootstrap

Backend: Python, FastAPI, Pydantic, SQLAlchemy, Alembic and PostgreSQL

Testing: Pytest, Vitest, flake8 and ESLint

Deployment: GitHub Actions, Terraform, AWS EC2, Nginx and Docker

# API endpoints
| Method | Address | What it does | Login needed |
|---|---|---|---|
| GET | `/api/products` | Show the menu | No |
| GET | `/api/products/{id}` | Show one drink | No |
| POST | `/api/products` | Add a drink | Yes |
| PATCH | `/api/products/{id}` | Change a drink | Yes |
| DELETE | `/api/products/{id}` | Archive a drink | Yes |
| POST | `/api/orders/quote` | Price a drink | No |
| POST | `/api/orders` | Place an order | No |
| GET | `/api/orders` | See all orders | Yes |
| PATCH | `/api/orders/{id}` | Change an order's status | Yes |
| POST | `/api/auth/login` | Staff login | No |
| GET | `/api/health` | Check the API is running | No |

# Running locally
You need Python 3.13, Node.js 26 and PostgreSQL.

1. Copy `backend/.env.example` to `backend/.env`, fill it in, and add a `STAFF_EMAIL` and `STAFF_PASSWORD`.
2. From the `backend` folder:
   ```
   python -m pip install -r requirements.txt
   python -m alembic upgrade head
   python -m app.seed
   python -m uvicorn app.main:app --reload
   ```
3. From the `frontend` folder, in a second terminal:
   ```
   npm ci
   npm start
   ```

The app runs at http://localhost:4200 and the API documentation at http://127.0.0.1:8000/docs.

# Running the tests
Run `python -m pytest` from `backend`, and `npm test` from `frontend`.

# Deployment
Run "App deployment" from the GitHub Actions tab, or "Destroy app stack" to remove it.

The server makes its own staff password. To see it, connect with EC2 Instance Connect and run `sudo cat /root/staff-login.txt`.
