# Email

```sh
cd apps/api
bunx wrangler secret put RESEND_API_KEY
```

The API sends the contact form and password reset links through
[Resend](https://resend.com)
([`services/mail.ts`](../apps/api/services/mail.ts)). It needs `RESEND_API_KEY`
and `EMAIL_FROM`. The contact form also needs `INSTITUTIONAL_EMAIL`
([configuration](configuration.md#variables)).

When one is missing, `POST /api/email/contact` and
`POST /api/email/password-reset/request` answer 503 and change nothing:

```json
{
  "ok": false,
  "error": {
    "code": "unavailable",
    "status": 503,
    "message": "Email is not configured",
    "traceId": "…"
  }
}
```

The password reset request refuses before it looks up the address, so the answer
does not reveal which addresses are registered.

## Turn email on

`EMAIL_FROM` is `onboarding@resend.dev` in
[`apps/api/wrangler.jsonc`](../apps/api/wrangler.jsonc), Resend's shared test
sender. It delivers only to the address of the Resend account owner and to
Resend's test inbox, `delivered@resend.dev`.

1. Create an API key in the Resend dashboard (API Keys) and set it as the
   `RESEND_API_KEY` secret, as above.
2. Set `INSTITUTIONAL_EMAIL`, the address that receives membership requests, to
   the Resend account owner's address under `vars` in `wrangler.jsonc`.
3. Deploy the API ([deploy](deploy.md)).

## Test it without mailing a person

1. Give an active member the address `delivered@resend.dev`.
2. Request a password reset for that address on the sign-in page.
3. Open the message under Emails in the Resend dashboard and follow its link.
4. Restore the member's address.

An inactive member gets no message.

## Send to any address

1. Give every member a real address. The sample members use `gmcan.dev`, which
   the project does not own. Whoever registers it would receive their reset
   links.
2. Verify a domain in Resend (Domains, then add the DNS records it shows).
3. Set `EMAIL_FROM` to an address on that domain in `wrangler.jsonc`.
4. Deploy the API.
