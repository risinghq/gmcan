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

| Owner type       | Slots              | File kind    |
| ---------------- | ------------------ | ------------ |
| `member`         | `photo`            | image        |
| `news`           | `photo`            | image        |
| `method`         | `photo`            | image        |
| `research_line`  | `photo`            | image        |
| `about`          | `photo`            | image        |
| `publication`    | `file`             | document     |
| `research_group` | `header`, `footer` | brand images |

Allowed extensions per kind, checked on the uploaded file's name
([`services/assets/files.ts`](../apps/api/services/assets/files.ts)):

| Kind        | Extensions                   |
| ----------- | ---------------------------- |
| image       | `png`, `jpg`, `jpeg`, `webp` |
| brand image | `png`, `svg`                 |
| document    | `pdf`                        |

## Save a record with its file

The create and update endpoints of news, members, methods, research lines,
publications and the group's about section take the record's file in the same
request. Send multipart with the JSON body in `data` and the file in `file`:

```sh
curl -b cookies.txt -X POST http://localhost:3000/admin/news \
  -F 'data={"statusCode":"draft","authorId":7,"newsKindCode":"general","translations":{...}}' \
  -F file=@photo.jpg
```

The record and its file commit in one batch: a refused file or a missing owner
leaves no record and no asset behind. Without a file, the same endpoints take
plain JSON and leave the slot as it is.

## Upload, replace, delete

`PUT /admin/assets` sets a slot on its own: the group's header and footer, and
any slot whose owner is already saved. `DELETE` empties a slot. Both need the
`content.write` permission
([`routes/admin/assets.ts`](../apps/api/routes/admin/assets.ts)).

```sh
# Upload, or replace the current file of a slot
curl -b cookies.txt -X PUT http://localhost:3000/admin/assets \
  -F 'data={"ownerType":"news","ownerId":56,"slot":"photo"}' -F file=@photo.jpg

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
| `GET /api/assets/:id/download` | The file as an attachment named for the uploaded file               |

A download is named for the file as it was uploaded, in `filename*` with a
quoted ASCII fallback. Assets stored before names were kept download as
`<id>.<ext>`. The bucket key never leaves the API.

## Bucket purge

The hourly scheduled run ([deploy](deploy.md#scheduled-work)) lists the bucket
and deletes two kinds of object
([`services/assets/purge.ts`](../apps/api/services/assets/purge.ts)):

| Object                       | Deleted when                    |
| ---------------------------- | ------------------------------- |
| No `asset` row names its key | it was uploaded over a day ago  |
| Its asset is retired         | `deletedAt` is over 30 days ago |

The day of grace covers an upload, which puts the file before its row commits.
Until the purge runs, a retired asset's file can be restored by pointing its
slot back at the row and clearing `deletedAt`. The asset rows stay, because
`asset_audit` references them.
