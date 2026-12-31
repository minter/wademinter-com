# Contact Forms — DigitalOcean Functions

Two serverless functions that receive form submissions and send them by email through Mailgun:

| Function | Form | Redirects to |
|----------|------|--------------|
| `site/contact` | https://wademinter.com/contact | https://wademinter.com/thanks |
| `site/watchparty-contact` | https://watchparty.app/#contact | https://watchparty.app/thanks |

Merging to `main` does **not** deploy these. Deploy them by hand after any change in this directory.

## Setup

### 1. Install the DO CLI

```sh
brew install doctl
doctl auth init
doctl serverless install   # or `doctl serverless upgrade` if it asks for one
```

### 2. Set the secrets

Create `functions/.env` (gitignored). `project.yml` substitutes these at deploy time, so all three must be set:

```sh
MAILGUN_API_KEY=...
TURNSTILE_SECRET_KEY=...              # Cloudflare Turnstile, wademinter.com widget
TURNSTILE_SECRET_KEY_WATCHPARTY=...   # Cloudflare Turnstile, watchparty.app widget
```

### 3. Connect to the namespace

Connecting needs an access key. The secret is shown once, so copy it before running the second command:

```sh
doctl serverless key create --name "deploy" --expiration 1d --namespace fn-9c0cb262-5a87-4b3f-affc-e4f730ee927b
doctl serverless connect fn-9c0cb262-5a87-4b3f-affc-e4f730ee927b --access-key "$(pbpaste)"
doctl serverless status   # should show function.wademinter.com
```

## Deploy

```sh
cd functions
doctl serverless deploy .
doctl serverless functions list   # both should show a new version
```

Then send a test message through each form.

## How it works

1. The form POSTs name, email, message, a honeypot field (`_gotcha`) and a Turnstile token
2. If the honeypot is filled, redirects to the thanks page without sending (bot caught)
3. If the Turnstile token is missing or rejected, returns a 403 page saying the message was not sent
4. Validates that name, email, and message are present
5. Sends email via Mailgun with Reply-To set to the submitter's address
6. Redirects to the thanks page on success

`npm test` in the repository root covers both functions.
