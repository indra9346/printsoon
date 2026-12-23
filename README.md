# PrintSoon

The PrintSoon online store: shop, live logo preview, cart, checkout, customer accounts, order tracking and an admin area.

Built with Next.js 16, React 19, TypeScript, Tailwind CSS 4, Drizzle ORM and MySQL (MariaDB also works).

**Putting it online:** see [DEPLOY-HOSTINGER.md](DEPLOY-HOSTINGER.md).

## Run it on your computer

1. Install Node.js 20.9 or newer, then run `npm install`.
2. Copy `.env.example` to `.env` and fill in `DATABASE_URL`, `SITE_URL=http://localhost:3100` and `UPLOAD_DIR=./uploads`.
   On Windows with MySQL Server 8 installed, `npm run db:start` runs a separate test database on port 3307, and `npm run db:setup-local` creates its database and `.env`.
3. `npm run db:migrate` creates the tables and `npm run db:import` loads the products.
4. `npm run admin:create -- you@example.com "Your Name"` makes an admin. The password is written to `admin-login.txt`.
5. `npm run dev`, then open http://localhost:3100. The admin is at `/admin`.

## Where things are

| Folder | What it holds |
| --- | --- |
| `src/app/(shop)` | Every page customers see |
| `src/app/admin` | The admin area |
| `src/app/actions` | Cart, checkout, account and admin actions |
| `src/components` | Header, product cards, product options, logo preview |
| `src/lib` | Database tables, prices, orders, email, uploads |
| `data/catalog.json` | Products exported from WordPress |
| `database/printsoon.sql` | The same data, ready to import on Hostinger |
| `public/media` | Product pictures |

Prices are always recalculated on the server, and amounts are stored in paise.
