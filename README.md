# Coffee_Harbor_CAD

CA for the Cloud Application Development module. A web app for a new coffee shop that brings the taste of Sydney to Dublin. Customers order drinks for collection, and staff manage the menu and see the orders.

## What it does
- **Customers** browse the menu, choose a size, milk, extras and quantity for each drink, and place one order for everything in their basket.
- **Staff** log in at `/staff` to see all orders, add, archive or hide drinks (mark them unavailable), and press **Ready for collection** on an order, which deletes it from the list.
- **Prices** are worked out by the server with the `cafe_rules` library, so the page never calculates them.
- **Staff login** uses Argon2 password hashes and a token (JWT) that lasts 60 minutes.

## Built with
- **Frontend:** Angular, TypeScript, Bootstrap
- **Backend:** Python, FastAPI, SQLAlchemy, Alembic, PostgreSQL
- **Tests and checks:** pytest, Vitest, flake8, ESLint
- **Deployment:** GitHub Actions, Terraform, AWS EC2, Nginx, Docker

## API endpoints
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
| DELETE | `/api/orders/{id}` | Delete an order (the Ready for collection button) | Yes |
| POST | `/api/auth/login` | Staff login | No |
| GET | `/api/health` | Check the API is running | No |

## Run it locally
You need Python 3.13, Node.js 26 and PostgreSQL.

1. Copy `backend/.env.example` to `backend/.env` and fill it in. Add a `STAFF_EMAIL` and `STAFF_PASSWORD` too.
2. In the `backend` folder:
   ```
   python -m pip install -r requirements.txt
   python -m alembic upgrade head
   python -m app.seed
   python -m uvicorn app.main:app --reload
   ```
3. In the `frontend` folder, in a second terminal:
   ```
   npm ci
   npm start
   ```

The app is at http://localhost:4200 and the API documentation is at http://127.0.0.1:8000/docs.

## Run the tests
- Backend: `python -m pytest` in the `backend` folder.
- Frontend: `npm test` in the `frontend` folder.

GitHub Actions runs the linters, tests and a build on every push.

## Deploy to AWS
- Run **App deployment** from the GitHub Actions tab. The site's address is printed as `public_ip` at the end of the Terraform Apply step.
- Run **Destroy app stack** to remove everything.
- The server makes its own staff password. To read it, connect with EC2 Instance Connect and run `sudo cat /root/staff-login.txt`.
