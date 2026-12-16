# BookNest – Smart Book Discovery & Online Bookstore

BookNest is a full-stack online bookstore web application built with **React.js** (frontend) and **Django + Django REST Framework** (backend) backed by **SQLite**.

## Tech Stack

- **Frontend:** React 18, Vite, React Router DOM, Axios, Bootstrap 5, Font Awesome
- **Backend:** Python, Django, Django REST Framework, Django CORS Headers
- **Database:** SQLite (local development), PostgreSQL-ready via `dj-database-url`

## 🚀 Live Deployment

| Service | Platform | Live Link |
|---|---|---|
| Frontend | Vercel | [Visit BookNest](https://frontend-flame-five-70.vercel.app/) |
| Backend | Render | [Backend Server](https://booknest-backend-v6oe.onrender.com/) |
| REST API | Render | [Books API](https://booknest-backend-v6oe.onrender.com/api/books/) |
| API Health | Render | [Health Check](https://booknest-backend-v6oe.onrender.com/api/health/) |
| Admin Panel | Render | [Django Admin](https://booknest-backend-v6oe.onrender.com/admin/) |
| Database | Render | PostgreSQL |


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
cd backend
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_booknest
python manage.py runserver
```

Backend API will run at: `http://127.0.0.1:8000/api/`

### 2. Frontend Setup (React)

Open a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Frontend app will run at: `http://localhost:5173`

## Default Demo Accounts (Created by `seed_booknest`)

- **Buyer Account:** `buyer` / `Buyer@123` (also `reader` / `Reader@123`)
- **Seller Account:** `seller` / `Seller@123` (redirects to `/seller` Seller Dashboard)
- **Admin Account:** `admin` / `Admin@123` (redirects to `/admin` Admin Dashboard)

To create another admin manually:
```powershell
python manage.py createsuperuser
```

## Running Tests

```powershell
cd backend
.\venv\Scripts\python.exe manage.py test
```
