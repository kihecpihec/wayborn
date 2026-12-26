# M2 expedition submission contract

Status: proposed for review by Ismar and Hanan, 6 December 2026. This is the shared
interface for the M2 walking-and-discovery alpha. It implements decisions D02, D05, D06,
D07, D15 and D16 in the [decision register](decisions/README.md) and the scenarios in the
[feature specifications](specifications/FEATURES.md); where they disagree, fix this document
in a reviewed change. The typed form is
[`prototype/map/src/contracts/expedition.ts`](../prototype/map/src/contracts/expedition.ts)
and the examples are in `prototype/map/fixtures/m2/`. Limits are trial values until the CPU
and finalization measurements in D06 are done; the rules version is provisional (D02/D05).

The local M2 integration implements staging, finalization, HTTP submission and mobile
SQLite synchronization. See [integration evidence](testing/m2-edge-sync-integration.md)
for executed checks and remaining hosted/device gates. A registered handler alone is not
proof that the full contract works; feature statuses remain planned pending all evidence.

## 1. Identity and trust

- The caller is identified by the Supabase access token (`Authorization: Bearer <JWT>`).
  The user is never read from the body. A body with any unknown field, including `userId`,
  `owner`, `xpAwarded` or cell lists, is rejected as `invalid_payload` and nothing is stored.
- The expedition `id` is a UUID created by the phone when the walk starts. The server key
  is `(user, id)`, so two users can never collide or read each other's expedition.
- XP, level, cells, owners and distance are always computed on the server. The phone may
  show provisional numbers; the response replaces them.

## 2. Samples, canonical form and hashes

A sample is `[sequence, segment, latitude, longitude, accuracyM, recordedAt]`.

- `sequence`: integer, contiguous from 0 over the whole expedition, across chunks.
- `segment`: integer, never decreasing. A new segment starts after a pause, interruption,
  rejected jump or any other gap. The server never bridges two segments.
- `latitude`, `longitude`: WGS84 degrees, **rounded by the phone to 7 decimal places**
  (about 1 cm). `accuracyM`: metres, rounded to 1 decimal place. Evaluation on the phone
  (provisional) and on the server uses the rounded values, so both give the same cells.
- `recordedAt`: UTC epoch milliseconds from the location provider, strictly increasing
  over the whole expedition.

**Canonical form.** One text line per sample, in order, UTF-8, each ending in `\n`:

```
{sequence},{segment},{latitude},{longitude},{accuracyM},{recordedAt}\n
```

Latitude and longitude use exactly 7 decimals, accuracy exactly 1, integers have no
padding. A value that rounds to zero is written without a minus sign (`0.0000000`).

- **Chunk hash** = lowercase hex SHA-256 of the canonical lines of that chunk.
- **Content hash** = lowercase hex SHA-256 of the canonical lines of **all** samples of the
  expedition in order. It does not depend on how the track was cut into chunks. The same
  samples sent as 6+6, 4+4+4 or one chunk are the same expedition
  (`expedition-walk.json`, plans A, B and C).

`scripts/check_contract.py` recomputes the fixture hashes with Python's `hashlib` and fails
if they differ, so the rule above is verified independently of the app and server code.

## 3. Endpoints

All requests are over HTTPS to the project's functions endpoint with the user's token.
Bodies are JSON with at most 256 KB (`payload_too_large` otherwise). Errors use section 4.

### Upload a chunk: `PUT /expeditions/{id}/chunks/{index}`

```json
{ "schema": "wayborn.expedition.v1", "index": 0, "firstSequence": 0,
  "samples": [[0,0,46.0500000,14.5000000,8.5,1796551200000]], "sha256": "<chunk hash>",
  "mode": "walk" }
```

`mode` (M3, D20) is `walk`, `run` or `cycle`: the rules version that evaluates the chunk is that
mode's own (`h3-walk-segments-v1`, `h3-run-segments-v1`, `h3-cycle-segments-v1`). It is optional only
so M2 clients keep working: absent means `walk`. It is not part of the chunk hash. A chunk or commit
that names a different mode than the one the expedition was started with is `id_conflict` and changes
nothing that was staged or stored.

Response `200`: `{ "index": 0, "sampleCount": 1000, "nextIndex": 1 }`.

- Indices are `0, 1, 2, ...`; an index beyond the next expected one is `chunk_missing`
  (retryable: send the missing chunk first). `firstSequence` must continue the previous
  chunk's last sequence, and the first sample's segment and time must not go back relative to
  the previous chunk's last sample, otherwise `out_of_order`.
- A chunk has at most 2,000 samples and 256 KB (`too_many_samples`, `payload_too_large`).
  The phone sends 1,000.
- Repeating a chunk with the same hash succeeds with the same response and changes nothing.
  Different content for an existing index is `id_conflict`.
- The server checks the chunk hash (`content_hash_mismatch`), validates ranges, ordering and
  times, and evaluates the chunk with the rules version, **carrying the evaluator state from
  the previous chunk**. Derived cells and state are staged privately; nothing is granted.
  A terminal rule failure (for example `unsupported_region`) rejects the whole expedition
  and nothing from it is kept.
- Staged chunks expire together 7 days after the upload's last chunk, and committing clears the
  expiry so the raw samples are kept. A user has at most 5 open uploads (`rate_limited` for a
  sixth) and 60 chunk requests per minute (`rate_limited`, retryable, with `Retry-After`; the
  per-minute limit is enforced by the endpoint, not the database).

### Commit: `POST /expeditions/{id}/commit`

```json
{ "schema": "wayborn.expedition.v1", "mode": "walk", "rulesVersion": "h3-walk-segments-v1",
  "startedAt": 1796551200000, "finishedAt": 1796551321000,
  "sampleCount": 12, "chunkCount": 2, "contentHash": "<content hash>" }
```

Checks, in this order; the first failure is returned and nothing is stored:

1. `unsupported_schema`, `invalid_payload` (unknown or forbidden fields), `unsupported_mode`
   (M3: `walk`, `run` or `cycle`, D20), `unsupported_rules_version` (a mode with another mode's version).
2. Result lookup: if `(user, id)` is already accepted with the same content hash, start and
   finish times, mode and rules version, return the stored result unchanged (`200`). A different
   content hash, or any of those fields differing, is `id_conflict`.
3. All `chunkCount` chunks are present and contiguous, else `chunk_missing` (retryable).
4. Recompute the content hash from the staged samples; differs from `contentHash` or
   `sampleCount` means `content_hash_mismatch`.
5. `too_many_samples` (over 100,000), `sample_density_exceeded` (more than
   `2 x duration in seconds + 100` samples).
6. Time policy (D16): `finishedAt` before `startedAt`, or `startedAt` before 2026-01-01 UTC, is
   `invalid_time`; a first sample before `startedAt` or a last sample after `finishedAt` is
   `sample_outside_activity`; `finishedAt` more than 10 minutes ahead of server time is the
   retryable `clock_ahead`. Any age in the past is accepted.
7. Finalize in **one transaction**: store the expedition result, insert the new cells into the
   user's discoveries (existing cells are not rewarded again), write one `first_discovery` XP
   ledger row per new cell, update the user's totals and cursor. Either everything commits or
   nothing does. Concurrent commits for the same `(user, id)` return one result; concurrent
   different expeditions sharing a new cell award that cell once.

Response `200`:

```json
{ "id": "…", "status": "accepted", "schema": "wayborn.expedition.v1", "mode": "walk",
  "rulesVersion": "h3-walk-segments-v1", "xpRulesVersion": "xp-rules-v1",
  "distanceM": 79.4, "acceptedSamples": 12, "rejectedSamples": {},
  "newCellCount": 3, "revisitedCellCount": 0, "xpAwarded": 30,
  "totals": { "xp": 30, "level": 1, "discoveredCells": 3 },
  "startedAt": 0, "finishedAt": 0, "receivedAt": 0, "finalizedAt": 0, "cursor": 7 }
```

The result is immutable and contains no coordinates and no chunk boundaries. `receivedAt` is
the server's own time, stored separately from the claimed times. XP follows `xp-rules-v1`
(10 per new cell). Cells arrive through the progress changes below, not in this body.

### Result and resume: `GET /expeditions/{id}`

`200` with the stored result if accepted; `200` with
`{ "id", "status": "open", "chunks": [{ "index", "sha256", "sampleCount" }] }` while chunks are
staged (so the phone can resume after a lost response); `404 not_found` otherwise. The phone
keeps all samples until the result is confirmed, so after expiry it can upload again.

### Progress changes: `progress_changes(after_cursor, page_size)`

Database function exposed over the API, owner-only by row-level security. `after_cursor` starts
at 0; `page_size` defaults to 500, at most 1,000. Response:

```json
{ "changes": [{ "cursor": 5, "type": "discovery", "cell": "8b…", "expeditionId": "…" },
              { "cursor": 6, "type": "xp", "reason": "first_discovery", "key": "8b…",
                "amount": 10, "xpRulesVersion": "xp-rules-v1", "expeditionId": "…" },
              { "cursor": 7, "type": "expedition", "result": { } }],
  "nextCursor": 7, "hasMore": false, "totals": { "xp": 30, "level": 1, "discoveredCells": 3 } }
```

The cursor is a per-user counter increased while that user's progress row is locked, so it
has no gaps and later changes always have a higher number than earlier ones, regardless of
commit timing. A second device starts at 0 and pages until `hasMore` is false. Applying the
same page twice changes nothing. Discoveries are never removed by a later change.

### M4 additions (D22)

- The commit may carry `captureRules`: `"capture-rules-v4"` from walks started with the app of 26 December 2026 or later, or `"capture-rules-v1"`, `"capture-rules-v2"` or `"capture-rules-v3"` from
  walks started earlier and still queued (all are accepted and answered with the rules the server evaluated with, v4). The server then evaluates loops from the
  staged samples, takes the claim time from the last sample, and adds `capture` to the result. Without it nothing changes.
- `progress_changes` may return `{ type: "capture", expeditionId, cells, takenCells }`.
- `rpc/set_display_name(p_name)` returns `{ status, displayName?, nextChangeAt? }`.
- `rpc/territory_view(p_after)` returns `{ cells: [[cell, owner, mine, since]], next, asOf }` for the
  caller's revealed cells only.

## 4. Errors

Every failure is `{ "error": { "code", "retryable", "message" } }`. The message is generic and
never contains coordinates, emails or tokens. The `retryable` flag decides client behavior;
the HTTP status is informational.

| Code | HTTP | Retryable | Meaning |
| --- | --- | --- | --- |
| `invalid_payload` | 400 | no | Malformed body, unknown or forbidden field |
| `unsupported_schema` | 400 | no | Unknown `schema` |
| `unsupported_mode` | 422 | no | Mode other than `walk`, `run` or `cycle` (D20) |
| `unsupported_rules_version` | 422 | no | Unknown rules version, or one that does not belong to the mode |
| `payload_too_large` | 413 | no | Body over 256 KB |
| `too_many_samples` | 422 | no | Chunk over 2,000 or expedition over 100,000 samples |
| `sample_density_exceeded` | 422 | no | Over 2 samples per second on average |
| `invalid_time` | 422 | no | Finish before start, or start before 2026-01-01 UTC |
| `sample_outside_activity` | 422 | no | Sample before start or after finish |
| `out_of_order` | 422 | no | Sequence or time not strictly increasing, or a sequence gap |
| `unsupported_region` | 422 | no | Latitude beyond 85 degrees |
| `coverage_limit` | 422 | no | Geometry guard of the rules was exceeded |
| `content_hash_mismatch` | 422 | no | Chunk or content hash differs from the samples |
| `id_conflict` | 409 | no | Same id with different content |
| `not_found` | 404 | no | Unknown expedition on GET |
| `chunk_missing` | 409 | yes | A chunk is not staged yet |
| `clock_ahead` | 422 | yes | Finish more than 10 minutes ahead of server time |
| `session_expired` | 401 | yes | Sign in again, then retry |
| `rate_limited` | 429 | yes | Too many requests; honor `Retry-After` |
| `server_error` | 500 | yes | Unexpected failure; the transaction was rolled back |

## 5. Phone behavior

- A finished walk is saved with its samples and its chunk plan before anything is sent.
  The plan (indices, sizes and hashes) is stored and reused after a restart or a lost
  response. The cap in D06 limits submission, never recording: the recorder keeps writing
  samples, and before an expedition nears 100,000 samples the app finishes it and continues in
  a new expedition with its own segment.
- Sync state per walk is `pending`, `uploading`, `confirmed`, `held` or `rejected`
  (`LocalSyncState` in the constants file). A retryable error moves the walk to `held` with a
  next attempt time and bounded backoff. A terminal error moves it to `rejected` and stops
  retrying that walk without blocking others. **No state, and no error, deletes samples**;
  only the player can discard a rejected walk (D16).
- Work belongs to the account that recorded it. The worker uses the current session for that
  account only and never sends another account's queue.
- A confirmed result updates the local confirmed-cell cache from the progress changes.
  Pending walks show provisional cells; confirmed cells never disappear.

## 6. Privacy and storage

Raw samples are stored privately on the server (decision 5, subject to Hanan's approval) with
owner-only row-level security; no other user, public query or result exposes them. Logs
contain ids, counts and codes, never coordinates. Retention and deletion are decided under
D12 before any external beta.

## 7. Fixtures and checks

| File | Purpose |
| --- | --- |
| `fixtures/m2/expedition-walk.json` | Twelve-sample walk in two segments, three chunk plans, independent hashes |
| `fixtures/m2/error-cases.json` | Declarative rejection and boundary cases for API-02, API-05, API-06 |

`python3 scripts/check_contract.py` verifies hashes, plans and that every error code is defined
here and in the constants. `src/expeditionContract.test.ts` checks the constants and cases.

## 8. Compatibility and open items

Additive fields in responses are allowed; a breaking change bumps the `schema` string, and the
server keeps accepting older schemas until old pending walks are accounted for. Settled during
implementation: the staging table layout, rate-limit mechanism, backoff constants and page
sizes. Frozen only after the D06 measurements: the numbers in section 3.
