# BookNest – Online Bookstore

BookNest is a full-stack online bookstore built with **React + Vite** (`http://localhost:3000`) and **Django + Django REST Framework + SimpleJWT** (`http://localhost:8000`).

## Tech Stack

- **Frontend:** React 18, Vite, React Router DOM, Axios, Bootstrap 5, Font Awesome
- **Backend:** Python, Django, Django REST Framework, Django CORS Headers
- **Database:** SQLite (local development), PostgreSQL-ready via `dj-database-url`

## Project Structure

```text
BookNest/
├── frontend/
│   ├── public/covers/          # Custom SVG book cover artwork
│   ├── src/
│   │   ├── components/         # Navbar, Footer, BookCard, SearchBar, CategoryCard, Routes
│   │   ├── context/            # AuthContext, CartContext, WishlistContext, ToastContext
│   │   ├── hooks/              # Custom hooks (useDebounce)
│   │   ├── pages/              # 13 complete application pages
│   │   ├── services/           # Axios API client with token interceptor
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   ├── vercel.json
│   └── .env.example
├── backend/
│   ├── booknest/               # Django settings & root URLs
│   ├── accounts/               # Registration, login, logout, profile APIs
│   ├── books/                  # Category, Book, Wishlist models, APIs, & seed command
│   ├── cart/                   # Cart & CartItem models and APIs
│   ├── orders/                 # Order & OrderItem models and checkout APIs
│   ├── dashboard/              # Admin dashboard stats & CRUD APIs
│   ├── manage.py
│   ├── requirements.txt
│   └── .env.example
├── .gitignore
└── README.md
```

## Local Setup Instructions

### 1. Backend Setup (Django)

```powershell
cd C:\Users\siddh\.gemini\antigravity\scratch\BookNest\backend
.\venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_books --with-orders
python manage.py runserver 8000
```

### Terminal 2 — Frontend (Port `3000`)
Make sure `frontend/.env` contains:
```env
VITE_API_BASE_URL=http://localhost:8000
```
Then run:
```powershell
cd C:\Users\siddh\.gemini\antigravity\scratch\BookNest\frontend
npm install
npm run dev
```

Open **`http://localhost:3000`** in your browser.

## Demo Accounts (Seeded by `seed_books`)

| Username | Password | Role | Purpose |
| :--- | :--- | :--- | :--- |
| `Priya` | `secret123` | `seller` | Owns all 54 seeded books; access `/seller`, `/seller/books`, `/seller/orders` |
| `Arjun` | `secret123` | `reader` | Buyer account with sample orders; access signed copies, cart, checkout, `/orders` |

## Seeded Catalogue Counts
- **Fiction:** 15
- **Non-Fiction:** 14
- **Children:** 13
- **Comics:** 12
- **Academic:** 0 (empty-filter demonstration)
- **Total:** 54 books (including 6 signed editions at IDs `9, 11, 18, 20, 42, 50`)

## Book Cover Sources

Seeded books use HTTPS cover IDs from Open Library. The seed command updates only the image field on existing matching seed rows, preserving book edits, seller ownership, prices, ratings, stock, descriptions, signed status, carts, wishlists, and orders. Re-run it after deploying the cover update:

```powershell
cd C:\Users\siddh\.gemini\antigravity\scratch\BookNest\backend
python manage.py seed_books
```

The app uses the same `imageUrl` field across book, cart, order, and seller screens. Legacy decorative URLs are ignored, and titles without a verified cover ID try an exact title-and-author lookup. The audit file [BOOK_COVER_SOURCES.md](BOOK_COVER_SOURCES.md) lists the ISBNs returned by the catalog, hosted cover URLs, and any remaining unmatched titles. Open Library asks public-facing sites to link its hosted cover images rather than bulk-download them, so the project ZIP contains code and source URLs, not redistributed cover files.

To audit and fill missing or broken cover URLs for all books (including future seller listings), run this after migrations and seeding:

```powershell
python manage.py sync_book_covers
```

It keeps accessible original cover URLs, searches for an exact title-and-author original when needed, and creates a category-styled custom SVG only when no original can be verified. Generated assets are stored in `frontend/public/covers/custom/`; `frontend/public/covers/cover_manifest.json` and `cover_catalog.csv` record all titles, authors, categories, ISBNs when documented, image paths, and whether each image is original or custom-generated. Edition values remain blank unless verified. Run the command before `npm run build` and redeploy Vercel so generated assets are included in the static frontend build.

