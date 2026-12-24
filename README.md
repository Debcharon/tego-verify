# tego-verify

English | [简体中文](README.zh-CN.md)

tego-verify adds an optional Cloudflare Turnstile or hCaptcha check to [tego](https://github.com/Debcharon/tego). Visitors complete it inside Telegram before messaging the admin. Only the verification page needs a public URL.

## 1. Create the verification page

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FDebcharon%2Ftego-verify)

Use the button to create a Vercel project, or open your existing project. Choose a production hostname such as `verify.example.com`. Register it with your CAPTCHA provider to get a site key and a secret key.

Run this command once. Save the 64-character hexadecimal signing key for both the app and the bot.

```sh
openssl rand -hex 32
```

## 2. Configure Vercel

Set these variables in the project’s **Production** environment.

| Variable | Value |
| --- | --- |
| `VERIFY_HOSTNAME` | Hostname only, e.g. `verify.example.com`, without a scheme, port, or path |
| `VERIFY_SIGNING_KEY` | The signing key you generated in step 1 |

Choose **one** provider and use its column below.

| Setting | Turnstile (default) | hCaptcha |
| --- | --- | --- |
| Value of `CAPTCHA_PROVIDER` | `turnstile` | `hcaptcha` |
| Site key variable | `TURNSTILE_SITE_KEY` | `HCAPTCHA_SITE_KEY` |
| Secret key variable | `TURNSTILE_SECRET_KEY` | `HCAPTCHA_SECRET_KEY` |

Save and **redeploy**. Open `/api/config` on your verification domain. You should see the selected provider and public site key. If it returns 503, check the variables above and redeploy.

Keep the bot token on the bot host. Never commit the signing key or CAPTCHA secret to Git or expose them through `NEXT_PUBLIC_*` variables.

## 3. Connect the bot

Set these variables in the tego bot’s environment. For Docker Compose, edit the bot’s `.env` file.

```dotenv
VERIFY_URL=https://verify.example.com
VERIFY_SIGNING_KEY=replace_with_the_same_key_as_vercel
```

Replace the example URL with your public HTTPS URL without a query string or fragment. Use the same signing key you saved in step 1. Restart the bot. For Compose, run `docker compose up -d`.

## 4. Test verification

1. Send the bot a private message from an unverified, non-admin account. Tap the verification button in the bot’s reply.
2. Complete and submit the check. If the link expires, return to the chat and send `/start`.
3. Wait for the bot to confirm verification, then **resend the original message** and check that the admin receives it.

## Local development

Create `.env.local` using `.env.example`. Run `pnpm install` and `pnpm dev`. Check changes with `pnpm test`, `pnpm typecheck`, and `pnpm build`.
