# Assets

Assets are the uploaded photos and PDFs. They live in an R2 bucket, the
`STORAGE` binding in [`wrangler.jsonc`](../apps/api/wrangler.jsonc)
(`gmcan-assets` in production, emulated under `apps/api/.wrangler/state` by
`wrangler dev`). The database records each file in the `asset` table, and the
record that shows a file points at its row.

## Owners and slots

A slot is a named place on an owner record that shows one file. Each slot is a
nullable `<slot>AssetId` column on the owner's table, such as
`news.photoAssetId`, that references `asset`. The owner types, their slots and
the file kind each accepts are in
[`services/assets/policy.ts`](../apps/api/services/assets/policy.ts).

| Owner type       | Slots                            | File kind                                                        |
| ---------------- | -------------------------------- | ---------------------------------------------------------------- |
| `member`         | `photo`                          | image                                                            |
| `news`           | `photo`                          | image                                                            |
| `method`         | `photo`                          | image                                                            |
| `research_line`  | `photo`                          | image                                                            |
| `about`          | `photo`                          | image                                                            |
| `publication`    | `file`                           | document                                                         |
| `research_group` | `facilities`, `header`, `footer` | `facilities` is an image; `header` and `footer` are brand images |

Allowed extensions per kind, checked on the uploaded file's name
([`lib/upload.ts`](../apps/api/lib/upload.ts)):

| Kind        | Extensions                   |
| ----------- | ---------------------------- |
| image       | `png`, `jpg`, `jpeg`, `webp` |
| brand image | `png`, `svg`                 |
| document    | `pdf`                        |

## Upload, replace, delete

All three need the `content.write` permission
([`routes/admin/assets.ts`](../apps/api/routes/admin/assets.ts)).

```sh
# Upload, or replace the current file of a slot
curl -b cookies.txt -X PUT http://localhost:3000/admin/assets \
  -F ownerType=news -F ownerId=56 -F slot=photo -F file=@photo.jpg

# Empty a slot
curl -b cookies.txt -X DELETE http://localhost:3000/admin/assets \
  -H 'Content-Type: application/json' \
  -d '{"ownerType":"news","ownerId":56,"slot":"photo"}'
```

An upload stores the file as `<uuid>.<ext>` in the bucket, inserts an `asset`
row and points the slot's column at it, in one batch. A delete sets the column
to `null`. Either way the asset that leaves the slot is retired: it gets a
`deletedAt` time, and the row and the file stay in place
([state](state.md#assets)). Deleting an owner record leaves its asset rows in
place.

Every upload, replace and delete adds a row to `asset_audit`.

A retired asset is no longer served: its URL answers `404`. The API answers
`400` for an unsupported slot or file type, `404` when the owner does not exist.

## Serving files

Responses carry absolute file URLs on the origin the request reached: the site
in production and under `bun run preview`, the API on port 3000 under
`bun run dev` ([`config.ts`](../apps/api/config.ts)). A slot's column only names
a served asset, so the URL is built from the column alone
([`services/assets/urls.ts`](../apps/api/services/assets/urls.ts)). A slot's
file is returned as a URL string, or `null` when the slot is empty. Publication
files are returned as `{ "inline": ..., "download": ... }` instead. A member
with no photo gets a `null` photo URL, and the site draws their initials.

| Endpoint                       | Response                                                            |
| ------------------------------ | ------------------------------------------------------------------- |
| `GET /api/assets/:id`          | The file, with `Cache-Control: public, max-age=31536000, immutable` |
| `GET /api/assets/:id/download` | The file with `Content-Disposition: attachment`                     |

## Orphan files

Nothing reconciles the bucket with the `asset` table. An object that no row
references stays in the bucket. `wrangler r2 object delete` removes it.
