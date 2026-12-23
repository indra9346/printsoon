# Putting PrintSoon on Hostinger

Based on Hostinger's help pages, December 2026. Menu names in hPanel may change slightly.

Go live on a temporary address first. Your WordPress site keeps running until you decide to switch.

## 1. Create the website

1. hPanel > **Websites > Create site > Web App**.
2. Choose **Continue with temporary domain**.
3. **Import your Git repository**, connect GitHub and pick `indra9346/printsoon`, branch `main`.
4. Build settings: framework **Next.js**, Node **22.x**, package manager **npm**, build command `npm run build`.

## 2. Create the database

1. Open the site > **Databases > Hostinger MySQL > Create**. This adds `DATABASE_URL` to the app for you.
   If you type it yourself, use `127.0.0.1` and not `localhost`, which Hostinger says can fail with "Access denied".
2. Open the database's page > **⋮ > Import data** and choose `database/printsoon.sql` from this project.
   Import it once, into the empty database.

## 3. Add the settings

Site dashboard > **Environment variables**:

| Name | Value |
| --- | --- |
| `SITE_URL` | The full address with `https://` and no slash at the end |
| `UPLOAD_DIR` | `/home/YOUR_USERNAME/printsoon-uploads` (your username is shown in hPanel) |
| `WP_URL` | The address of your WordPress site, such as `https://printsoon.in`. Products are copied from it. Must differ from `SITE_URL` |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Razorpay > Account & Settings > API keys. Start with test keys |
| `RAZORPAY_WEBHOOK_SECRET` | A long random text you make up |
| `SMTP_HOST`, `SMTP_PORT` | `smtp.hostinger.com` and `465` |
| `SMTP_USER`, `SMTP_PASS` | The mailbox that sends order emails, such as support@printsoon.in |

Press **Restart** after changing any of them. Never put these values in GitHub.

## 4. Make yourself the admin

1. Create an account on the new website with your email.
2. Databases > **phpMyAdmin** > table `users` > edit your row > change `role` from `customer` to `admin`.
3. Open `/admin`.

## 5. Turn on Razorpay

Razorpay > **Webhooks > Add**: address `https://YOUR-ADDRESS/api/razorpay/webhook`, the same secret as above, event **payment.captured**.
Place a test order with test keys. It should show as Paid in the admin. Then switch to live keys.

## 6. Connect the WordPress admin

WordPress stays the place where products are edited, if you want that. The shop copies products, prices, stock, pictures and categories into its own database, so it stays fast when WordPress is slow or down. It never writes to WordPress.

1. Set `WP_URL` and restart.
2. In the new admin open **WordPress** and press **Sync now**. It takes a minute or two.
3. For instant updates, follow the steps under **Instant updates** on that page: four webhooks in WooCommerce, with the address and secret shown there. WooCommerce sends them in the background, usually within a minute of saving.
4. The shop also checks everything by itself every 6 hours. You can change this on the same page.

A product you edit in the new admin stops following WordPress, so your change is kept. Its page has a button to follow WordPress again.
Orders, customers, coupons, reviews, menu, pages and blog are managed only in the new admin.

## 7. Check that uploads survive

Hostinger replaces the app's own folder on every deploy, and its help pages do not promise that other folders are kept. Test it before going live:
upload a logo with an order, press **Redeploy**, then download the logo from the order in the admin.
If it is gone, do not go live yet. Ask Hostinger support for a permanent folder and put it in `UPLOAD_DIR`.

## 8. Switch printsoon.in to the new site

**Decide about WordPress first.** Two websites cannot share one address:
- *Keep WordPress for editing products:* move it to its own address, such as `wp.printsoon.in`, before step 4 below, then set `WP_URL` to that address and change the four webhooks if their address changes. Do not delete it.
- *Stop using WordPress:* leave `WP_URL` empty. Everything is managed in the new admin.


Hostinger cannot replace a WordPress site in place, and removing a site **cannot be undone**.

1. Download a full backup of the WordPress files and database, and keep it on your computer.
2. Note your DNS records, especially MX (email).
3. If printsoon.in is the main domain of the plan, set another domain as main.
4. Remove the WordPress website from printsoon.in (only after it is moved or no longer needed). Leave **Delete email service** unticked.
5. Create the Web App again on printsoon.in, or connect the domain to the app you already have.
6. Set `SITE_URL=https://printsoon.in`, restart, and update the addresses of the Razorpay and WooCommerce webhooks.
7. Check that email still works, and submit `https://printsoon.in/sitemap.xml` in Google Search Console.

Old WordPress product, category and page addresses keep working.

## Later updates

Every push to `main` on GitHub redeploys the site. Products, prices and orders live in the database, so an update never changes them.
Database layout changes come with the code: run `npm run db:migrate` once after an update that adds a file to `drizzle/`.
Do not import `printsoon.sql` again: that file is only for the first setup.
