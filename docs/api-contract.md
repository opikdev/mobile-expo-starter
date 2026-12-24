# API contract

The app works with any API that behaves as described here. `pnpm dev` runs a sample of one, from `scripts/sample-api.ts`. To use your own, set `EXPO_PUBLIC_API_URL` to its address.

## Endpoints

| Method and path | Request | Success | Errors the app handles |
|---|---|---|---|
| `POST /v1/users` | `{ email, password }` | 201, the user | 400 with `errors`, 409 `email-taken`, 429 |
| `POST /v1/sessions` | `{ email, password, delivery: "body" }` | 201 `{ token, expiresAt }` | 400, 401 `invalid-credentials`, 429 |
| `DELETE /v1/sessions/current` | None | 204, and ends the session | 401 counts as signed out |
| `GET /v1/users/me` | None | 200, the user | 401 |
| `DELETE /v1/users/me` | `{ password }` | 204, and deletes the user, their data, and their sessions | 401, 403 for a wrong password |
| `GET /v1/notes?limit=20&cursor=` | `cursor` from `meta.nextCursor` | 200 `{ data: Note[], meta: { nextCursor } }`, newest first | 401 |
| `POST /v1/notes` | `{ title, body }`, `Idempotency-Key` header | 201, the note | 400 with `errors`, 401, 422 |
| `GET /v1/notes/{id}` | None | 200, the note, with an `ETag` header | 401, 404 `not-found` |
| `PATCH /v1/notes/{id}` | `{ title, body }`, `If-Match` header | 200, the note, with a new `ETag` | 400, 401, 404, 412 `version-mismatch` |
| `DELETE /v1/notes/{id}` | None | 204 | 401, 404 |

- A user is `{ id, email, createdAt }`. A note is `{ id, title, body, createdAt, updatedAt }`. Timestamps are ISO 8601 in UTC. The app ignores extra fields.
- `title` is 1 to 200 characters, `body` at most 10,000, `email` at most 254, and `password` 12 to 128. The app checks the same limits before it sends anything.
- `nextCursor` is `null` on the last page.
- Someone else's note is 404, like one that doesn't exist.

Both app stores require account deletion inside the app, so `DELETE /v1/users/me` isn't optional.

## Sessions

The app sends `Authorization: Bearer <token>` with every request after signing in. It never reads the token or `expiresAt`. When a session ends, answer 401 `unauthorized`, and the app asks people to sign in again.

There's no refresh token. Give sessions a long life, such as 30 days, because people don't expect to sign in to a phone app every week.

## Retries and concurrency

- `POST /v1/notes` answers with the first note when it gets an `Idempotency-Key` it has seen with the same body, and 422 for another body. Phones often lose the answer to a request that worked.
- `PATCH` with an old version in `If-Match` gets 412. The app then asks whether to overwrite the other change or load it.

## Errors

Every error is `application/problem+json` per [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457), and the app looks at `type`:

```json
{
  "type": "urn:problem:validation-failed",
  "title": "Request validation failed",
  "status": 400,
  "detail": "The request has invalid fields.",
  "errors": [{ "field": "title", "detail": "Use 1 to 200 characters." }]
}
```

| Type | What the app shows |
|---|---|
| `urn:problem:validation-failed` | Each `errors` item next to the field that `field` names |
| `urn:problem:invalid-credentials` | A message to check the email and password |
| `urn:problem:unauthorized` | The sign-in screen |
| `urn:problem:email-taken` | A message to sign in instead |
| `urn:problem:not-found` | That it doesn't exist or was deleted |
| `urn:problem:version-mismatch` | The question which version to keep |
| Any 429 | When to try again, from the `Retry-After` header in seconds |
| Any other 4xx | The `detail`, so write it for people |
| Any 5xx | A message to try again |

Send `X-Request-Id` with every answer, so people can quote it when something fails.

The browser preview calls the API from another address. To use it with your own API, allow that with CORS. Phones don't need this.
