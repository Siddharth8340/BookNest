# BookNest

BookNest is a bookstore where readers can browse books, save favourites and place demo orders. Sellers can list books, upload covers and track fulfilment. The React frontend talks to a Django REST API.

**Live on Vercel**
[Open the BookNest storefront](https://booknest-online-store.vercel.app/) | [Backend API](https://backend-ten-chi-34.vercel.app/)

[Run locally](#run-locally) · [Demo accounts](#demo-accounts) · [Project map](#project-map) · [Django admin](#django-admin-access) · [API](#api) · [Tests](#tests) · [Deployment](#deployment)

## Run locally

Use two PowerShell terminals, both starting in the repository root. Install Python with pip and Node.js with npm first. The project was checked with Python 3.14, Django 6.1.4, Node.js 26 and npm 11. SQLite is the local default.

### 1. Start Django

```powershell
cd backend
python -m venv venv
.\venv\Scripts\python.exe -m pip install -r requirements.txt
.\venv\Scripts\python.exe manage.py migrate
.\venv\Scripts\python.exe manage.py seed_books --with-orders
.\venv\Scripts\python.exe manage.py runserver 8000
```

Leave the server running. Open [API health](http://localhost:8000/api/health/) and check that `status` is `ok`. Using the virtual environment's Python directly keeps Django and Pillow in the same environment without requiring PowerShell activation.

Use the seed command on a development database. It assigns fixed book IDs and can update existing cover URLs. Omit `--with-orders` to skip sample orders. The flag adds six orders only when the orders table is empty.

### 2. Start React

```powershell
cd frontend
npm ci
$env:VITE_API_BASE_URL = "http://localhost:8000"
npm run dev
```

Open [BookNest](http://localhost:3000). To keep the API address across terminal sessions, put the following line in `frontend/.env` and restart Vite.

```dotenv
VITE_API_BASE_URL=http://localhost:8000
```

The [API client](frontend/src/services/api.js) adds the `/api` prefix. With no configured base URL, it sends requests to the frontend's own origin. The local Vite server uses port 3000 and has no API proxy.

## Demo accounts

Use [Sign in](http://localhost:3000/login) after seeding a fresh database. The seed command sets passwords only when creating the accounts.

| Role | Username | Password | Try first |
| --- | --- | --- | --- |
| Reader | `Arjun` | `secret123` | Save a book, check the profile counts and place a demo order |
| Seller | `Priya` | `secret123` | Open Seller Hub, list a book and review incoming orders |

These credentials are for local demos. The login form includes demo autofill. Remove it and avoid seeding demo users on a public service.

### What to expect

- **Catalogue.** A fresh seed contains 54 books across Fiction (15), Non-Fiction (14), Children (13) and Comics (12). Academic starts empty. Category counts include signed books.
- **Signed editions.** Guests see 48 books. Signing in unlocks six signed titles and their horizontally scrollable shelf. Explore Books requests 12 books per page. The API default is five.
- **Reader account.** Search by title or author, filter by category or rating, sort results, save books and manage cart quantities. The profile displays order and wishlist counts. Select a count to open the corresponding page.
- **Checkout.** Prices are in Indian rupees. Card payments are simulated. Cash on delivery is marked paid when all items are delivered. Readers can cancel eligible orders while still placed.
- **Seller Hub.** Search your listings by title, author or category regardless of letter case. Add or edit books, review sales and mark order items shipped or delivered.

**Inventory limitation.** A book stores availability. The [serializer](backend/books/serializers.py) displays 10 copies for an in-stock book and zero otherwise. Checkout checks availability but does not decrement a quantity.

## Project map

| Location | Responsibility |
| --- | --- |
| [frontend/src/App.jsx](frontend/src/App.jsx) | React Router routes, providers, shared layout and scroll reset |
| [pages](frontend/src/pages) and [components](frontend/src/components) | Storefront, account screens, seller tools, route guards and page styles |
| [context](frontend/src/context) and [services](frontend/src/services) | Authentication, cart, wishlist, notifications and Axios requests with JWT refresh |
| [backend/booknest](backend/booknest) | Django settings, URL routing, health check and cover delivery |
| [users](backend/users) and [accounts](backend/accounts) | Custom user model, registration, JWT sessions and profile updates |
| [books](backend/books) | Catalogue, category counts, wishlist, cover handling and management commands |
| [cart](backend/cart) and [orders](backend/orders) | Cart items, checkout, order snapshots, status and cancellation |
| [dashboard](backend/dashboard) | Seller analytics, listing ownership, fulfilment and staff APIs |

### Browser routes

| Area | Paths |
| --- | --- |
| Public | `/`, `/books`, `/books/:id`, `/categories`, `/login`, `/register` |
| Signed in | `/profile`, `/wishlist`, `/cart`, `/checkout`, `/orders`, `/orders/:id`, `/order-confirmation/:id` |
| Seller | `/seller`, `/seller/books`, `/seller/books/new`, `/seller/books/:id/edit`, `/seller/orders` |

## Django admin access

[Deployed admin panel](https://backend-ten-chi-34.vercel.app/admin/) | [Local admin panel](http://localhost:8000/admin/)

Sign in with a staff account that has the required permissions to manage books, wishlists, carts and orders. If you already created a superuser, use the panel connected to the database where you created it.

To create a local superuser after running migrations, start in the repository root and run the following in PowerShell.

```powershell
cd backend
.\venv\Scripts\python.exe manage.py createsuperuser
```

Follow the prompts for your username, email and password. Keep administrator credentials private and out of version control.

The React `/admin` route is currently inaccessible because [AuthContext](frontend/src/context/AuthContext.jsx) sets `isAdmin` to false. Use the Django admin links above.

## API

The local API base is `http://localhost:8000/api/`. Use trailing slashes. Protected requests use `Authorization: Bearer <access-token>`.

| Purpose | Endpoints relative to the API base |
| --- | --- |
| Health | `GET health/` |
| Sessions | `POST users/register/`, `POST users/login/`, `POST users/token/refresh/`, `POST users/logout/` |
| Profile | `GET users/me/`, `PUT accounts/profile/` |
| Catalogue | `GET categories/`, `GET books/`, `GET books/<id>/` |
| Wishlist | `GET/POST wishlist/`, `DELETE wishlist/<id>/` |
| Cart | `GET cart/`, `POST cart/add/`, `PATCH cart/items/<id>/`, `DELETE cart/remove/<id>/`, `DELETE cart/clear/` |
| Orders | `GET orders/`, `POST orders/create/`, `GET orders/<id>/`, `POST orders/<id>/cancel/` |
| Seller | `seller/dashboard/`, `seller/books/`, `seller/books/<id>/`, `seller/orders/`, `seller/orders/<id>/` |

Try a [public catalogue request](http://localhost:8000/api/books/?page=1&page_size=12) or inspect the [root URL configuration](backend/booknest/urls.py) for the full route tree.

## Book covers

Sellers can paste an image address or upload a JPEG, PNG or WebP file up to 5 MB and 20 megapixels. The form previews the image before submission. Uploads use the multipart field `cover_file`. Pillow converts them to JPEG within 1000 × 1500 pixels. Django saves them under `backend/media/covers/` and serves them at `/api/covers/<uuid>.jpg`.

Seeded covers use Open Library links and local artwork. See [cover sources](BOOK_COVER_SOURCES.md), the [manifest](frontend/public/covers/cover_manifest.json) and the [CSV catalogue](frontend/public/covers/cover_catalog.csv).

For optional cover maintenance, run the following from `backend` with network access.

```powershell
.\venv\Scripts\python.exe manage.py sync_book_covers
```

The command checks the catalogue, searches for matching covers and can generate fallback SVGs in `frontend/public/covers/custom/`. It can overwrite image references, including seller listings. Back up the database and review generated files before rebuilding the frontend.

## Tests

Run the Django checks and test suite from `backend`. The suite uses a separate test database.

```powershell
.\venv\Scripts\python.exe manage.py check
.\venv\Scripts\python.exe manage.py test
```

[Integration tests](backend/books/tests.py) cover authentication, catalogue access, pagination, uploads, seller ownership, checkout and delivery. From `frontend`, run `npm run build` to compile the production bundle in `dist/`. There is no frontend test script. For a browser check, sign in as each demo user and try the actions in the account table.

## Deployment

- **Backend.** Use `backend` as the working directory. Install `requirements.txt`, run migrations and `python manage.py collectstatic --noinput`, then start `gunicorn booknest.wsgi:application` on Linux. WhiteNoise serves collected static files.
- **Configuration.** Set a unique `SECRET_KEY`, `DEBUG=False`, comma-separated hostnames in `ALLOWED_HOSTS` and full frontend origins in `CORS_ALLOWED_ORIGINS`. Set `DATABASE_URL` for PostgreSQL. Review [settings.py](backend/booknest/settings.py) before deployment.
- **Uploads.** Mount persistent storage at `backend/media` and use a stable public API address. Uploaded cover URLs include the request host. Database backups alone do not preserve image files.
- **Frontend.** Use `frontend` as the project root, set `VITE_API_BASE_URL` to the public backend origin before building, run `npm ci` and `npm run build`, then publish `dist/`. [vercel.json](frontend/vercel.json) routes deep links to the React app.

See the [deployment and academic guide](DEPLOYMENT_AND_ACADEMIC_GUIDE.md) for hosting and presentation notes.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| `No module named 'PIL'` | Reinstall requirements with the same virtual environment's Python used to run Django. Pillow provides `PIL`. |
| Cannot reach the server | Check the health endpoint, the frontend API origin and the backend's allowed origins. Restart Vite after changing its environment. |
| Port 3000 is busy | Vite uses strict port selection. Check whether BookNest is already running before starting another instance. |
| Demo login fails | Check that you seeded the database used by the running server. Reseeding preserves existing passwords. |
| Cover missing after deployment | Check the stored image URL, the persistent media directory and whether the latest generated SVGs were included in the frontend build. |
