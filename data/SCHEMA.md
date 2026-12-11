# `data/leaderboard.json` schema

The public site reads this file and nothing else for standings, dates, citations, pending claims, hashes, and downloads. `index.html` does not contain a second copy of that data.

Dates are ISO-8601 strings. The page displays them in UTC. `last_crack_date` may be JSON `null`.

Do not put a legal name in any field. Use a public mark or handle. Do not invent winners. The arrays below are empty until a real result is published. Example objects in this document use the word `PLACEHOLDER` and are not results.

`launch_date` in the shipped file is `2026-12-11T00:00:00Z`, the day the board went live. `current_release` is `v13.1` for XD Fleet. `hash_timestamps` ships as `[]` until a write-up hash is posted. `downloads` lists the v13.1 challenge save and the public source release. Example objects later in this document still use `PLACEHOLDER` and are not the live rows.

## Top-level fields

| Field | Type | Rule |
| --- | --- | --- |
| `last_crack_date` | `null` or string | `null` means the challenge has never had a full crack. The counter then starts at `launch_date`. A string must be an ISO-8601 instant. The counter then starts at that instant. |
| `launch_date` | string | ISO-8601 instant. Required. |
| `last_update` | string | When this file last changed. Prefer an ISO-8601 instant. |
| `current_release` | string | Release label shown in the hero, such as `v13.1`. |
| `full_breaks` | array | Length 0 to 3. Index 0 is the $100 slot, index 1 is $50, index 2 is $25. Order is award order, not a sort key. |
| `partial_breaks` | array | Length 0 to 7. Index 0 is Red, then Orange, Yellow, Green, Blue, Indigo, Violet. Order is arrival order. |
| `citations` | array | Bug-reporter citations. May be empty. |
| `pending_claims` | array | Hashes posted after a finding is received. Objects `{ sha256, received_date, status }`. May be empty. |
| `hash_timestamps` | array | Objects `{ sha256, posted_at, status }`. |
| `downloads` | array | Objects `{ label, file, sha256 }`. |

Unknown extra fields are ignored. The page shows a visible error if the file is missing, is not JSON, or breaks a required type. A bad row is skipped and named in a visible warning. Extra full breaks past 3, or partial breaks past 7, are not shown; the warning says so.

## `full_breaks[]`

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `handle` | string | yes | Public mark or handle. |
| `summary` | string | yes | What was shown, in a sentence or two. |
| `method_class` | string or `null` | no | Method label. Later full breaks need a different method, or a working bypass of a published fix. |
| `awarded_at` | string or `null` | no | ISO-8601 instant. |
| `writeup_sha256` | string or `null` | no | SHA-256 of the write-up. 64 hex characters. |
| `writeup_url` | string or `null` | no | `http` or `https` URL. Any other scheme is not linked. |
| `payout_note` | string or `null` | no | Optional note about the BTC (or USDC) payout. The USD amounts are fixed by slot and are not read from JSON. |

## `partial_breaks[]`

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `handle` | string | yes | Public mark or handle. |
| `summary` | string | yes | What was shown. |
| `severity` | string | yes | `medium`, `high`, or `critical`. |
| `awarded_at` | string or `null` | no | ISO-8601 instant. |
| `writeup_sha256` | string or `null` | no | SHA-256 of the write-up. |
| `writeup_url` | string or `null` | no | `http` or `https` URL. |

Colour is not a field. It comes from the array index.

## `citations[]`

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `handle` | string | yes | Public mark or handle. |
| `note` | string | yes | What is being cited. |
| `cited_at` | string or `null` | no | ISO-8601 instant. |

## `pending_claims[]`

Post one object here when a finding arrives, then commit that change. The public git history of the commit is the timestamp for who was first. Do this within 48 hours of receipt. Leave the array empty when there is nothing waiting.

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `sha256` | string | yes | SHA-256 of the write-up. 64 hex characters, or text containing `PLACEHOLDER` in an example. |
| `received_date` | string | yes | ISO-8601 instant when the finding was received. |
| `status` | string | yes | Short status, for example `received`, `posted`, `disclosed`. |

## `hash_timestamps[]`

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `sha256` | string | yes | Hex SHA-256 of a write-up, posted before submission. |
| `posted_at` | string | yes | ISO-8601 instant when the hash was posted publicly. |
| `status` | string | yes | Short status, for example `posted`, `accepted`, `superseded`. |

## `downloads[]`

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `label` | string | yes | Human-readable name. |
| `file` | string | yes | Relative path or `http`/`https` URL. A value containing `PLACEHOLDER` is shown as text and is not linked. |
| `sha256` | string | yes | SHA-256 of the file. |

## Example values

These objects are examples for editors. They are not winners, posts, or files. Every human-readable value contains `PLACEHOLDER`.

```json
{
  "last_crack_date": null,
  "launch_date": "2026-01-01T00:00:00Z",
  "last_update": "2026-12-09T00:00:00Z",
  "current_release": "v13.1",
  "full_breaks": [
    {
      "handle": "PLACEHOLDER-HANDLE",
      "summary": "PLACEHOLDER — not a real full break.",
      "method_class": "PLACEHOLDER-method",
      "awarded_at": "2026-01-01T00:00:00Z",
      "writeup_sha256": "PLACEHOLDER — 64 hex characters",
      "writeup_url": null,
      "payout_note": "PLACEHOLDER"
    }
  ],
  "partial_breaks": [
    {
      "handle": "PLACEHOLDER-HANDLE",
      "summary": "PLACEHOLDER — not a real partial break.",
      "severity": "medium",
      "awarded_at": "2026-01-01T00:00:00Z",
      "writeup_sha256": "PLACEHOLDER — 64 hex characters",
      "writeup_url": null
    }
  ],
  "citations": [
    {
      "handle": "PLACEHOLDER-HANDLE",
      "note": "PLACEHOLDER — not a real citation.",
      "cited_at": "2026-01-01T00:00:00Z"
    }
  ],
  "pending_claims": [
    {
      "sha256": "PLACEHOLDER — replace with a 64-character hexadecimal SHA-256",
      "received_date": "2026-01-01T00:00:00Z",
      "status": "PLACEHOLDER — example row, not a real claim"
    }
  ],
  "hash_timestamps": [
    {
      "sha256": "PLACEHOLDER — replace with a 64-character hexadecimal SHA-256",
      "posted_at": "2026-01-01T00:00:00Z",
      "status": "PLACEHOLDER — example row, not a real post"
    }
  ],
  "downloads": [
    {
      "label": "PLACEHOLDER — XD Fleet v13.1 challenge file",
      "file": "PLACEHOLDER-xd-fleet-v13.1.bin",
      "sha256": "PLACEHOLDER — replace with the file's 64-character hexadecimal SHA-256"
    }
  ]
}
```

A real SHA-256 looks like `0123456789abcdef` repeated to 64 characters. Do not publish an example hash as if it were a commitment. Leave the `PLACEHOLDER` text until the hash exists.

## Empty live file

`full_breaks`, `partial_breaks`, `citations`, and `pending_claims` ship as `[]`. The page then draws three unclaimed full-break slots and seven faded colour slots, and says that no citations and no pending claims have been recorded. Fill an index only when that result has actually been awarded. Add a pending claim only when a finding has actually been received.
