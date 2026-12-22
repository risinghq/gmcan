# Email

```sh
cd apps/api
bunx wrangler secret put RESEND_API_KEY
```

The API sends the contact form and password reset links through
[Resend](https://resend.com)
([`services/mail.ts`](../apps/api/services/mail.ts)). It needs `RESEND_API_KEY`
and `EMAIL_FROM` ([configuration](configuration.md#variables)). The contact form
also needs an address to write to, which an administrator sets in the dashboard
under **Correo de solicitudes**. The database holds it, so a change needs no
deploy, and a reset of the sample data keeps it.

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

1. Verify a domain in Resend (Domains, then add the DNS records it shows). Set
   `EMAIL_FROM` to an address on it in
   [`apps/api/wrangler.jsonc`](../apps/api/wrangler.jsonc).
2. Create an API key in the Resend dashboard (API Keys) and set it as the
   `RESEND_API_KEY` secret, as above.
3. Deploy the API ([deploy](deploy.md)).
4. Sign in as an administrator and save the address under **Correo de
   solicitudes**.

## Password resets to sample members

The sample members use `unmsm.edu.pe` addresses, and one of them may be a real
person's mailbox. `PASSWORD_RESET_FROM` in `wrangler.jsonc` therefore sends
reset links from `onboarding@resend.dev`, Resend's shared test sender. It
delivers only to the address of the Resend account owner and to Resend's test
inbox, `delivered@resend.dev`.

Once every member has their own address, remove `PASSWORD_RESET_FROM` and
deploy. Reset links then come from `EMAIL_FROM` and reach any address.

## Test it without mailing a person

1. Give an active member the address `delivered@resend.dev`.
2. Request a password reset for that address on the sign-in page.
3. Open the message under Emails in the Resend dashboard and follow its link.
4. Restore the member's address.

An inactive member gets no message.
