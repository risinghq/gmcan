# Localization

The site's locales are `LOCALES`, `es` and `en`, in
[`contracts/src/common/locale.ts`](../packages/contracts/src/common/locale.ts).
The API and the web app both read it. The first, `es`, is `DEFAULT_LOCALE`. Text
that varies by locale is stored per locale; everything else is stored once.

## Choosing the locale of a response

[`middleware/public-locale.ts`](../apps/api/middleware/public-locale.ts) runs on
every `/api` path except `/api/email/*`, and on `/admin/*`. That includes the
asset and placeholder image endpoints, which return the same bytes in every
locale and only carry the header. It reads `Accept-Language`, keeps the language
part of each entry (`en-US` becomes `en`), and takes the first entry in header
order that is in `LOCALES`. It ignores `q` weights. With none it uses
`DEFAULT_LOCALE`.

The response states the choice:

```console
$ curl -si -H 'Accept-Language: en-US,es;q=0.8' http://localhost:3000/api/news | grep -i '^content-language\|^vary'
content-language: en
vary: Accept-Language, Origin
```

Services pick the matching `<table>_translation` rows for that locale, for
example `news_translation` and `member_translation`.

The web app sends `Accept-Language: en` or `es` on every public API request,
following the language the visitor selected
([`token.interceptor.ts`](../apps/web/src/app/token.interceptor.ts)).

## Writing localized content

Admin endpoints that create or update localized records take a `translations`
object keyed by locale code. Its contract builds it with `translationsOf`, a
strict object with one key per locale, so a missing or extra locale fails
validation with a 400.

```json
{
  "statusCode": "draft",
  "authorId": 1,
  "newsKindCode": "general",
  "translations": {
    "es": { "title": "…", "summary": "…", "body": "…" },
    "en": { "title": "…", "summary": "…", "body": "…" }
  }
}
```

## Add a locale

1. Add its code to `LOCALES`. Type checks then point at every place that lists
   text per locale, such as the seed and the web app's languages.
2. Put the code in the `locale` table. Every translation table references it, so
   a translation row for an unlisted locale is refused. Only `seedLocales` in
   [`db/seed/lookups.ts`](../apps/api/db/seed/lookups.ts) fills the table from
   `LOCALES`, and it runs only when seeding, so a new database needs nothing
   more. A database that is already seeded needs one row, from `apps/api`
   (`--remote` instead of `--local` for the deployed database):

   ```sh
   bunx wrangler d1 execute gmcan --local --command "INSERT INTO locale (code) VALUES ('pt')"
   ```

3. Write translation rows for it. Admin writes now require them, and existing
   rows have none.
4. The web app's languages and interface strings are in
   [`shared/models/languages.ts`](../apps/web/src/app/shared/models/languages.ts);
   add an entry there to let visitors choose it.

Lookup values such as news kinds and member types have their own translation
tables, filled by the seed
([`db/seed/lookups.ts`](../apps/api/db/seed/lookups.ts)).
