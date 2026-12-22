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

The web app sends `Accept-Language` on every public API request with the
language of the build that serves the page, and `es` on admin requests
([`token.interceptor.ts`](../apps/web/src/app/token.interceptor.ts)).

## Stored text

A table with localized text has one `translations` column, a JSON object with
one key per locale. [`lib/translations.ts`](../apps/api/lib/translations.ts)
lists the schema of each one. A public read takes one field of the response's
locale in SQL with `translated(table, locale)(field)`. An admin read takes every
locale with `parseTranslations`, which reports a value that does not match its
schema.

## Interface text

The web app uses Angular's build-time i18n. Spanish is the source locale and is
served at the root; English is built from the same code and served under `/en`
(`i18n` in [`angular.json`](../apps/web/angular.json)). Each build inlines only
its own strings, and its `LOCALE_ID` formats dates and numbers.

Templates mark text with `i18n` (`i18n-<attribute>` for an attribute), code uses
`` $localize`…` ``, and counts are ICU plural messages. A word with two senses
carries a meaning, as in `i18n="computer|"`, so each sense gets its own
translation.

After changing interface text, extract the messages from `apps/web`:

```sh
bun run i18n
```

It writes `src/locale/messages.json`, which git ignores. Copy each new or
changed id into
[`src/locale/messages.en.json`](../apps/web/src/locale/messages.en.json) with
its English text, and delete ids that no longer exist. Message ids come from the
Spanish text, so editing a Spanish string gives it a new id. The build sets
`i18nMissingTranslation` to `error`, so it fails until the English is written.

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
   text per locale, such as the seed.
2. Write the text of existing rows in the new locale. Admin writes now require
   it, and an admin read of a row without it fails.
3. Add the locale to `i18n.locales` in
   [`angular.json`](../apps/web/angular.json) with its `subPath` and a
   translation file written as in [Interface text](#interface-text). The path
   prefix of each build is mapped in
   [`shared/site-language.ts`](../apps/web/src/app/shared/site-language.ts).

The names of news kinds, member types and the other fixed lists are in
[`lib/labels.ts`](../apps/api/lib/labels.ts), one per locale.
