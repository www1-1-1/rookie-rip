# Rookie Rip

Website and order backend for Rookie Rip custom youth team trading card packs. Deploy on Netlify from this folder (Git import, not Netlify Drop).

- `site/`: static site (`index.html` builder, `studio.html` print studio, legal pages, `js/print-render.js`)
- `netlify/functions/`: upload-photo, create-order, stripe-webhook, admin, admin-photo, status, cleanup (daily)
- Storage: Netlify Blobs (`orders`, `photos`)

Environment variables: `ADMIN_TOKEN`, `OWNER_EMAIL`, `SITE_URL`, `RESEND_API_KEY`, `FROM_EMAIL`, `REPLY_TO_EMAIL`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_TAX`.
Without `STRIPE_SECRET_KEY` the site takes reservations; with it, parents pay through Stripe Checkout.
