# BookNest – Deployment Guide & Academic Project Documentation

> **Note:** Complete and test the project locally before following the deployment steps below.

---

## Part 1: Deployment Guide (GitHub → Render → Vercel)

### A. Push Project to GitHub

1. Create a new empty repository named `BookNest` on GitHub (do **not** initialize with README/license since your local folder already has `README.md` and `.gitignore`).
2. Verify `.gitignore` in `BookNest/.gitignore` excludes:
   - `venv/` (Python virtual environment)
   - `node_modules/` and `dist/` (React dependencies & build output)
   - `db.sqlite3` (local SQLite database)
   - `.env` (local secrets)
3. Open a terminal inside `BookNest/` and run:

```powershell
git init
git add .
git commit -m "Initial commit: Complete BookNest full-stack application"
git branch -M main
git remote add origin https://github.com/<your-username>/BookNest.git
git push -u origin main
```

---

### B. Deploy Django Backend on Render (with Persistent PostgreSQL)

> **Why PostgreSQL instead of SQLite on Render?**  
> Render's free Web Service filesystem is **ephemeral**—every redeploy or instance restart wipes local files such as `db.sqlite3`. Therefore, SQLite is ideal for local development, while **Render Managed PostgreSQL** ensures user accounts, books, and customer orders persist safely in production.

1. In `backend/requirements.txt`, add `psycopg2-binary` (or `psycopg[binary]`) so Django can connect to PostgreSQL on Render.
2. On [Render](https://render.com):
   - Click **New + → PostgreSQL** and create a free database named `booknest-db`. Copy its **Internal Database URL**.
   - Click **New + → Web Service** and connect your `BookNest` GitHub repository.
3. Configure the Render Web Service:
   - **Root Directory:** `backend`
   - **Runtime:** `Python 3`
   - **Build Command:**
     ```bash
     pip install -r requirements.txt && python manage.py collectstatic --noinput && python manage.py migrate && python manage.py seed_booknest
     ```
   - **Start Command:**
     ```bash
     gunicorn booknest.wsgi:application
     ```
4. Add **Environment Variables** in Render:
   - `SECRET_KEY` = *(generate a strong random string)*
   - `DEBUG` = `False`
   - `DATABASE_URL` = *(paste your Render PostgreSQL Internal Database URL)*
   - `ALLOWED_HOSTS` = `<your-render-service>.onrender.com`
   - `CORS_ALLOWED_ORIGINS` = `http://localhost:5173` *(update with your Vercel URL after Step C)*
5. Deploy and verify `https://<your-render-service>.onrender.com/api/health/` returns `{"status": "ok", "service": "BookNest API"}` and `/api/books/` returns the seeded catalog.

---

### C. Deploy React Frontend on Vercel

1. On [Vercel](https://vercel.com), click **Add New → Project** and import your `BookNest` GitHub repository.
2. Configure Project Settings:
   - **Root Directory:** `frontend`
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add **Environment Variable** in Vercel:
   - `VITE_API_BASE_URL` = `https://<your-render-service>.onrender.com/api`
4. React Router SPA routing is already handled by `frontend/vercel.json`:
   ```json
   {
     "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
   }
   ```
5. Click **Deploy** and copy your live Vercel URL (e.g., `https://booknest-app.vercel.app`).

---

### D. Connect Vercel Frontend & Render Backend

1. Go back to **Render → Environment Variables** and update:
   - `CORS_ALLOWED_ORIGINS` = `https://booknest-app.vercel.app`
2. Trigger a quick manual redeploy (or save env vars to restart Render).
3. Test on your live Vercel URL:
   - Homepage loads featured books and categories from Render API.
   - Register a new user, log in, add books to Wishlist & Cart, place an order.
   - Log in as `admin` (`Admin@123` — change password immediately in production!) and test Admin Dashboard CRUD.

---

## Part 2: Academic Project Presentation & Viva Guide

### 1. Project Introduction & Objectives
- **Introduction:** BookNest is a full-stack online bookstore and smart book discovery web application separating presentation (React SPA) and business logic/data persistence (Django REST Framework + SQLite/PostgreSQL).
- **Objectives:**
  1. Enable fast book discovery with search, category filtering, featured shelves, and sorting.
  2. Provide secure token-based authentication for readers and administrators.
  3. Support full e-commerce workflows: Wishlist, Shopping Cart, Checkout, Order History, and stock management.
  4. Empower administrators with a protected control center for books, categories, users, and orders.

### 2. System Architecture & Workflows
- **Client-Server Decoupled Architecture:**
  - **React Frontend (Port 5173):** Manages UI state via Context API (`AuthContext`, `CartContext`, `WishlistContext`, `ToastContext`), client routing via `react-router-dom`, and HTTP calls via an Axios instance (`src/services/api.js`) that injects `Authorization: Token <key>` automatically.
  - **Django REST Backend (Port 8000):** Organizes domain logic into 5 modular apps (`accounts`, `books`, `cart`, `orders`, `dashboard`), validating inputs via DRF Serializers and executing ACID transactions via Django ORM.
- **Database Relationships (Simple Explanation):**
  - **One-to-Many (`Category` → `Book`):** One category holds many books (`Book.category` ForeignKey).
  - **Many-to-Many via `Wishlist` (`User` ↔ `Book`):** A user can save multiple books, and a book can be wishlisted by multiple users (enforced unique per `(user, book)`).
  - **One-to-One (`User` ↔ `Cart`):** Each user owns one active shopping cart.
  - **One-to-Many (`Cart` → `CartItem`):** A cart holds multiple `CartItem` rows linking to a `Book` and `quantity`.
  - **One-to-Many (`User` → `Order` → `OrderItem`):** A user can place many orders; each order snapshots `book_title` and `price` at checkout time so future price edits do not alter historical receipts.

### 3. Advantages, Limitations & Future Enhancements
- **Advantages:** Clean separation of concerns, responsive UI, atomic order transactions preventing overselling, role-based access control (`IsAuthenticated` & `IsAdminUser`).
- **Limitations:** Simulated payment methods only (no live payment gateway), single-currency display (`$`), basic keyword search.
- **Future Enhancements:** Real Stripe/Razorpay integration, user book reviews & ratings, AI/collaborative book recommendations, email order notifications.

### 4. Important Viva Questions & Answers
1. **Why use Django REST Framework instead of standard Django views?**  
   DRF provides serializers for clean JSON conversion and validation, built-in `TokenAuthentication`, and permission classes (`IsAuthenticated`, `IsAdminUser`) tailored for decoupled SPAs like React.
2. **How does React authenticate with Django without CSRF issues?**  
   React sends the user's DRF `Token` in the `Authorization: Token <key>` HTTP header via an Axios request interceptor, which is stateless and avoids cookie-based CSRF errors across origins.
3. **Why does `OrderItem` store `book_title` and `price` separately from `Book`?**  
   To preserve accurate historical invoices even if an administrator later updates a book's price or removes a book from the catalog.
4. **How do you prevent race conditions or negative stock during checkout?**  
   `OrderCreateView` wraps checkout in `@transaction.atomic`, checks `item.quantity <= item.book.stock` on the server, calculates totals strictly from database prices, and decrements `Book.stock` atomically.
5. **What is CORS and why is `django-cors-headers` needed?**  
   Browsers block cross-origin requests by default (e.g., `localhost:5173` calling `127.0.0.1:8000`). `django-cors-headers` adds `Access-Control-Allow-Origin` headers for whitelisted frontend origins.

### 5. Practical Demonstration Script (5-Minute Walkthrough)
1. **Homepage (`/`):** Highlight the navbar, hero search bar, Featured Books, Popular Categories, Bestsellers, and customer testimonials.
2. **Discovery (`/books` & `/books/:id`):** Search for `"Clean"`, filter by `"Technology & Coding"`, sort by price, and open a Book Details page.
3. **Authentication (`/register` or `/login`):** Sign in as `reader` (`Reader@123`).
4. **Wishlist & Cart (`/wishlist`, `/cart`):** Heart a book, move it to the cart, adjust quantity (`+`/`-`), and show live total recalculation.
5. **Checkout & Order History (`/checkout`, `/orders`):** Fill shipping details, select Cash on Delivery, place order, show unique `BN-...` order number, and view it in Order History.
6. **Admin Dashboard (`/admin`):** Log in as `admin` (`Admin@123`), show Dashboard stats, add/edit a book, and update an order's status from `Pending` to `Shipped`.
