# Slow Ember Shop · 慢火咖啡

A full-stack online shop for a small-batch coffee roaster. Customers browse coffees, filter by roast, fill a cart and place an order. Shop staff log in to an admin page to see orders and move them through `pending → preparing → shipped → completed`.

> **Demo project.** No payment is taken and nothing is shipped. Please use made-up details when you place a test order.

<!-- Add screenshots here once the app is running, e.g. docs/shop.png and docs/admin.png -->

## How this project was built

This project was built with AI assistance (Claude by Anthropic). I used it the way a junior developer uses a senior pair programmer: it wrote the first version, and I went through every file to understand how it works, ran it on my own machine, and fixed and extended it myself. The section below lists the changes I made on my own.

### My changes

<!-- List the features or fixes you wrote yourself, with a short note on how you did them. For example:
- Added a "Clear cart" button (client/src/pages/CartPage.jsx, cartReducer "clear" action)
- Added product search on the shop page
-->

- _Coming soon_

## Features

**Customers**

- Browse four coffees, each with an original SVG bag illustration, origin, process, roast level and tasting notes
- Filter by roast (light / medium / dark); the filter is kept in the URL, so a filtered page can be bookmarked
- Cart with quantity controls, saved in `localStorage` so it survives a page refresh
- Checkout form with field-by-field validation and clear error messages
- Order confirmation page with an order number such as `SE-00042`

**Shop staff**

- Admin login with a JSON Web Token (expires after 2 hours, then the page logs out by itself)
- Dashboard: total orders, pending orders and revenue (cancelled orders excluded)
- Order list with customer details and items, filter by status, change status in place

**Everywhere**

- Loading, empty and error states with a "Try again" button
- Keyboard and screen-reader friendly: skip link, visible focus, labelled controls, live regions for updates
- Responsive layout from phone to desktop, system fonts only, no CSS framework

## Tech stack

| Part | Tools |
| --- | --- |
| Front end | React 19, React Router 7, Vite, plain CSS |
| Back end | Node.js 22+, Express 5, `pg` (node-postgres) |
| Database | PostgreSQL |
| Auth | `bcryptjs` for password hashing, `jsonwebtoken` for tokens |
| Tests | Node's built-in test runner (`node --test`) |
| CI | GitHub Actions: back-end tests and front-end build on every push |

## Project structure

```
slow-ember-shop/
├── client/                  React front end (Vite)
│   ├── src/
│   │   ├── api.js           every call to the back end goes through here
│   │   ├── auth/            AuthContext: admin login state
│   │   ├── cart/            CartContext: cart state (useReducer + localStorage)
│   │   ├── components/      CoffeeBag, ProductCard, QuantityInput, Layout, ...
│   │   ├── pages/           one file per page (Shop, Cart, Checkout, Admin, ...)
│   │   └── styles.css
│   └── vite.config.js       forwards /api to the back end during development
└── server/                  Express back end
    ├── index.js             starts the server
    ├── db/                  schema.sql, product data, setup script
    ├── src/
    │   ├── app.js           builds the Express app (middleware + routes)
    │   ├── config.js        reads and checks environment variables
    │   ├── routes/          products, orders, auth, admin
    │   ├── middleware/      requireAdmin, rate limiting, security headers, errors
    │   └── lib/             validation and helpers
    └── test/                unit tests
```

## How it works

```
Browser (React)  ──fetch /api/...──▶  Express  ──SQL──▶  PostgreSQL
```

1. The shop page asks `GET /api/products` for the coffees.
2. The cart lives only in the browser until checkout.
3. Checkout sends `POST /api/orders` with **only product ids and quantities**. The server looks up the real prices in the database, works out the total, and saves the order and its items in one transaction.
4. The admin page logs in with `POST /api/auth/login`, gets a token, and sends it as `Authorization: Bearer <token>` on every admin request.

## Security notes

- **Secrets stay out of Git.** Real values live in `server/.env`, which is ignored by Git. Only `.env.example` (with empty values) is committed.
- **Passwords are never stored.** The admin password is stored only as a bcrypt hash.
- **SQL injection:** every query uses parameters (`$1`, `$2`), never string building with user input.
- **Prices come from the server,** so editing the request in the browser cannot change what an order costs.
- **No public "get order by id" route.** Order ids are simple numbers, so such a route would let anyone read other customers' details. Only a logged-in admin can list orders.
- **Login rate limit:** 5 attempts per 15 minutes per IP address. Wrong email and wrong password give the same message.
- **CORS** only allows the front-end address set in `CLIENT_ORIGIN`.
- Input is checked on the server as well as in the browser, request bodies are limited to 20 kB, and error responses never include internal details.

## Run it on your computer

You need **Node.js 22 or newer** and a **PostgreSQL** database.

### 1. Get a database

Pick one:

- **Local:** install PostgreSQL, then create an empty database called `slow_ember_shop` (for example with pgAdmin, or `CREATE DATABASE slow_ember_shop;` in `psql`).
- **Hosted:** create a database on a hosted PostgreSQL service such as Neon and copy its connection string.

### 2. Set up the back end

```powershell
cd server
npm install
npm run setup:env
```

`npm run setup:env` creates `server/.env` for a local database called `slow_ember_shop`. It asks for your PostgreSQL password and a new admin email and password (typing is hidden), and generates `JWT_SECRET` on your computer. Nothing secret is printed.

To fill it in by hand instead, run `Copy-Item .env.example .env` and edit `server/.env`. The comments in the file explain each value. **Never commit this file or paste its contents anywhere.**

- `DATABASE_URL`: your connection string
- `JWT_SECRET`: a long random string. Generate one with
  `node -p "require('node:crypto').randomBytes(48).toString('hex')"`
- `ADMIN_EMAIL` and `ADMIN_PASSWORD`: the admin account to create (password at least 12 characters)

Then create the tables, the four coffees and the admin account, and start the server:

```powershell
npm run db:setup
npm run dev
```

Check http://localhost:3000/api/health. It should show `{"status":"ok"}`.

Once the admin account exists, you can empty the `ADMIN_PASSWORD=` line in `.env`. The server never reads it, and running `npm run db:setup` again without it leaves the admin account as it is.

### 3. Start the front end

In a second terminal:

```powershell
cd client
npm install
npm run dev
```

Open http://localhost:5173. The admin page is at http://localhost:5173/admin/login.

### Tests

```powershell
cd server
npm test
```

GitHub Actions runs the same tests and a front-end build on every push (`.github/workflows/ci.yml`). It installs with `npm ci`, so commit both `package-lock.json` files.

## API

| Method | Path | Who | What it does |
| --- | --- | --- | --- |
| GET | `/api/health` | anyone | Checks that the server and database are up |
| GET | `/api/products?roast=light` | anyone | Lists coffees (roast filter optional) |
| GET | `/api/products/:slug` | anyone | One coffee, e.g. `/api/products/morning-mist` |
| POST | `/api/orders` | anyone | Places an order: `{ customer: { name, email, phone, address }, items: [{ productId, quantity }] }` |
| POST | `/api/auth/login` | anyone | `{ email, password }` → `{ token, admin }` |
| GET | `/api/admin/summary` | admin | Order counts and revenue |
| GET | `/api/admin/orders?status=pending` | admin | Newest 200 orders with items (status filter optional) |
| PATCH | `/api/admin/orders/:id/status` | admin | `{ status }` → changes an order's status |

Errors come back as `{ "error": "message", "details": { "field": "message" } }` with a matching HTTP status code.

## Deploying (live demo)

The live demo runs as **one free Render web service** that serves both the API and the built React app, with the database on **Neon** (hosted PostgreSQL). Everything is described in [`render.yaml`](render.yaml).

1. **Database:** create a free project on [Neon](https://neon.com) (region: Singapore) and copy its connection string.
2. **Render:** sign in with GitHub, choose **New → Blueprint**, and pick this repository. Render reads `render.yaml` and asks for:
   - `DATABASE_URL`: the Neon connection string
   - `ADMIN_EMAIL` and `ADMIN_PASSWORD`: the admin account to create (at least 12 characters)
   
   `JWT_SECRET` is generated by Render, so it never leaves their servers.
3. Each deploy builds the React app, installs the server, and runs `npm run db:setup` (safe to run again: it only adds what is missing).
4. After the first deploy you can delete `ADMIN_PASSWORD` in Render's Environment settings. The admin account stays.

Notes:
- The free plan sleeps after 15 minutes without visitors, so the first page load can take about a minute.
- Test orders on the live demo are deleted automatically after 7 days (`ORDER_RETENTION_DAYS`).
- `VITE_` variables end up in the public JavaScript bundle, so never put a secret in one. The live demo does not need any, because the website and the API share one address.

## Licence

Personal portfolio project. Product names, copy and illustrations are original to this project.
