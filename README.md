# 7 STORE — Full-Stack E-Commerce Platform

A full-stack e-commerce web application built with **React + CSS** (`E_commerce_frontEnd/`), **Node.js + Express** (`express_backend/`), and **MySQL** (`database/`).

---

## Prerequisites

- [Node.js](https://nodejs.org/) (v18+ recommended)
- `npm` (included with Node.js)
- [MySQL](https://dev.mysql.com/downloads/) (8.0+ or MariaDB) running on `localhost:3306`

---

## Getting Started (After Cloning)

### 1. Clone the repository
```bash
git clone https://github.com/md-mohe-med/Project_Boustia.git
cd Project_Boustia
```

### 2. Configure & Run the Express Backend + MySQL (`http://localhost:8000`)
```bash
cd express_backend
npm install
```

Create `express_backend/.env` from `.env.example`:
```env
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_root_password
DB_NAME=seven_store
PORT=8000
```

Start the Express server:
```bash
npm start
```
On first startup, [db.js](express_backend/db.js) automatically:
1. Creates the `seven_store` database if it does not exist.
2. Runs [database/schema.sql](database/schema.sql) to create all 9 tables.
3. Seeds initial data from [database/seed.sql](database/seed.sql) if empty.

*(Alternatively, you can import `database/schema.sql` and `database/seed.sql` manually in MySQL CLI / MySQL Workbench.)*

### 3. Install & Run the React Frontend (`http://localhost:5173`)
Open a second terminal:
```bash
cd E_commerce_frontEnd
npm install
npm run dev
```
Open **`http://localhost:5173`** in your browser.

---

## Project Structure

```text
ProjectBoustia/
├── database/
│   ├── schema.sql                # MySQL schema (9 tables)
│   └── fakedata.sql                  # Initial SQL seed data (categories, products, users, orders, support_tickets)
├── express_backend/              # Node.js + Express REST API (port 8000)
│   ├── .env.example              # Environment variable template
│   ├── db.js                     # MySQL pool, auto-migration & seeding
│   ├── package.json
│   └── server.js                 # REST API endpoints
├── E_commerce_frontEnd/          # React 19 + Vite + CSS storefront (port 5173)
│   ├── public/
│   │   ├── logo.png              # 7 STORE brand logo & favicon
│   │   └── product*.jpg          # Product images
│   └── src/
│       ├── api/                  # API client modules (auth, products, categories, cart, checkout, user, support, admin)
│       ├── components/           # Storefront, User Dashboard & Admin Dashboard components
│       ├── context/              # AuthContext & ProductContext
│       ├── css/                  # Modular stylesheets
│       └── data/storeService.js  # Local storage helper utilities
├── docs/                         # Security audit & writeup reports
└── README.md
```

---

## Demo Accounts

| Role | Email | Password |
|---|---|---|
| **Admin** | `admin@store.com` | `admin123` |


---

## Key Features

- **Storefront:** Auto-scrolling hero product slider, category filtering, search, sorting, and product detail pages.
- **Cart & Checkout:** Guest and authenticated cart persistence, cart merge on login, and MySQL-backed checkout.
- **User Dashboard (`/account`):** Personal Info, Password & Security, Order History, Saved Addresses, Customer Support tickets, and Exit Dashboard.
- **Admin Dashboard (`/admin`):** Overview Analytics, Products, Categories, Orders, Customers, Support Queue, and Exit Dashboard.

---

## Build for Production

```bash
cd E_commerce_frontEnd
npm run build
```
