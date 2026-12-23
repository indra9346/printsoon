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
2. Redeploy. The first time the site starts with an empty database it creates the tables and loads the products from `database/printsoon.sql` by itself. It never touches a database that already has tables.

## 3. Add the settings

Site dashboard > **Environment variables**:

| Name | Value |
| --- | --- |
| `SITE_URL` | The full address with `https://` and no slash at the end |
| `UPLOAD_DIR` | `/home/YOUR_USERNAME/printsoon-uploads` (your username is shown in hPanel) |
| `WP_URL` | The address of your WordPress site, such as `https://printsoon.in`. Products are copied from it. Must differ from `SITE_URL` |
| `WP_KEY`, `WP_SECRET` | WooCommerce key, see step 6. Leave empty at first |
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

The WordPress shop already uses Razorpay, so use the same account. Both shops can share it: each ignores the other's payments.
Add this website under Razorpay > Account & Settings > **Business website detail** before using live keys.
If Razorpay's message ever gets lost, the shop asks Razorpay itself every 4 minutes and when the customer opens the order page.

## 6. Connect both admins

The new admin and the WordPress admin can work together. The shop keeps its own database, so it stays fast when WordPress is slow or down.

1. Set `WP_URL` and restart. In the new admin open **WordPress** and press **Sync now**. This already works without a key, reading only.
2. In WordPress open **WooCommerce > Settings > Advanced > REST API > Add key**: an administrator, permission **Read/Write**. Copy both values straight away, they are shown once.
3. Add them as `WP_KEY` (Consumer key) and `WP_SECRET` (Consumer secret) and restart.
4. In the new admin open **WordPress** and press **Connect both ways**. This makes the ten WooCommerce webhooks for you.
5. In **WooCommerce > Settings > Emails** switch off the customer emails. The new website sends them, so customers would get everything twice.

| What | New admin to WordPress | WordPress to new admin |
| --- | --- | --- |
| Product name, texts, price, stock, categories, pictures, option values | At once when saved | Usually within a minute |
| New products | Yes, once "Show on website" is ticked | Yes |
| New orders | Yes, in the background | No. Orders placed in the old WordPress shop stay there |
| Order status | At once | Usually within a minute, and the customer is emailed |
| Coupons | Yes | Yes, if they use rules this shop has |

- Anything WordPress misses is sent again every 5 minutes. The shop also compares all products every 6 hours.
- WordPress has fewer order steps. Design approval, Printing and Shipped all show there as Processing.
- Changed in both places at once: the new admin asks which version of the product to keep.
- A price removed in the new admin is switched off in WordPress, not deleted. Adding or renaming a whole option is done in WordPress.
- Only in the new admin: "Show on website", best-seller score, minimum quantity, "first order only" coupons, tracking, reviews, messages, menu, pages and blog.

## 7. Check that uploads survive

Hostinger replaces the app's own folder on every deploy, and its help pages do not promise that other folders are kept. Test it before going live:
upload a logo with an order, press **Redeploy**, then download the logo from the order in the admin.
If it is gone, do not go live yet. Ask Hostinger support for a permanent folder and put it in `UPLOAD_DIR`.

## 8. Switch printsoon.in to the new site

**Decide about WordPress first.** Two websites cannot share one address:
- *Keep WordPress for editing products:* move it to its own address, such as `wp.printsoon.in`, before step 4 below, then set `WP_URL` to that address and press **Connect both ways** again. Do not delete it.
- *Stop using WordPress:* leave `WP_URL` empty. Everything is managed in the new admin.


Hostinger cannot replace a WordPress site in place, and removing a site **cannot be undone**.

1. Download a full backup of the WordPress files and database, and keep it on your computer.
2. Note your DNS records, especially MX (email).
3. If printsoon.in is the main domain of the plan, set another domain as main.
4. Remove the WordPress website from printsoon.in (only after it is moved or no longer needed). Leave **Delete email service** unticked.
5. Create the Web App again on printsoon.in, or connect the domain to the app you already have.
6. Set `SITE_URL=https://printsoon.in`, restart, update the Razorpay webhook address, press **Connect both ways** again, and delete the old PrintSoon webhooks in WooCommerce that point to the temporary address.
7. Check that email still works, and submit `https://printsoon.in/sitemap.xml` in Google Search Console.

Old WordPress product, category and page addresses keep working.

## Later updates

Every push to `main` on GitHub redeploys the site. Products, prices and orders live in the database, so an update never changes them.
Database layout changes come with the code: run `npm run db:migrate` once after an update that adds a file to `drizzle/`.
Do not import `printsoon.sql` again: that file is only for the first setup.
