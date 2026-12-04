# 7 STORE — E-Commerce Platform

A full-stack e-commerce web application built with **React + CSS** (`E_commerce_frontEnd/`) and **Node.js + Express** (`express_backend/`), backed by a JSON data store (`E_commerce_frontEnd/public/data/store.json`).

---

## Prerequisites

- [Node.js](https://nodejs.org/) (v18+ recommended)
- `npm` (included with Node.js)
- `git`

---

## Getting Started (After Cloning)

### 1. Clone the repository
```bash
git clone <your-repository-url>
cd ProjectBoustia
```

### 2. Install & Run the Express Backend (`http://localhost:8000`)
Open a terminal in the project root:
```bash
cd express_backend
npm install
npm start
```
You should see:
```text
Express JSON-backed API running at http://localhost:8000
```

### 3. Install & Run the React Frontend (`http://localhost:5173`)
Open a **second** terminal in the project root:
```bash
cd E_commerce_frontEnd
npm install
npm run dev
```
Then open **`http://localhost:5173`** in your browser.

---

## Project Structure

```text
ProjectBoustia/
├── E_commerce_frontEnd/          # React 19 + Vite + CSS storefront
│   ├── public/
│   │   ├── data/store.json       # Shared JSON database (categories, products, users, orders, support_tickets)
│   │   ├── logo.png              # 7 STORE brand logo & favicon
│   │   └── product*.jpg          # Product images
│   └── src/
│       ├── api/                  # API client modules (auth, products, categories, cart, checkout, user, support, admin)
│       ├── components/           # Storefront & Admin UI components
│       ├── context/              # AuthContext & ProductContext
│       ├── css/                  # Modular stylesheets
│       └── data/storeService.js  # Local JSON fallback helpers
├── express_backend/              # Node.js + Express REST API (port 8000)
│   ├── package.json
│   └── server.js                 # Reads/writes E_commerce_frontEnd/public/data/store.json
├── docs/                         # Security audit & testing documentation
└── README.md
```

---

## Demo Accounts (`store.json`)

| Role | Email | Password |
|---|---|---|
| **Admin** | `admin@store.com` | `admin123` |
|

---

## Key Features

- **Storefront:** Auto-scrolling hero product banner, category filtering, search, sorting, and product detail pages.
- **Cart & Checkout:** Guest and authenticated cart persistence, cart merge on login, and order checkout.
- **User Dashboard (`/account`):** Personal Info, Password & Security, Order History, Saved Addresses, Customer Support tickets, and Exit Dashboard.
- **Admin Dashboard (`/admin`):** Overview Analytics, Products, Categories, Orders, Customers, Support Queue, and Exit Dashboard.

---

## Build for Production

```bash
cd E_commerce_frontEnd
npm run build
```
