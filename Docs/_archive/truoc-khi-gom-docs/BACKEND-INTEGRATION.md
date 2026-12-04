# Backend Integration Handoff

This guide describes how a future backend can replace the frontend demo data and interactions. **It is documentation only:** no backend, API client, or server integration has been implemented. The frontend remains the current project scope.

## Current frontend boundary

The present app runs without a server:

- Lot and product descriptions are static data in `client/src/App.jsx`.
- Translated display content is in `client/src/i18n.js`.
- Demo bid amounts, bid counts, and this-browser bid history are stored in local storage; countdowns and the signed-in user remain in React state.
- Saved lots and user-created demo listings are stored in local storage and are not tied to an account.
- The profile and auction creation screens are local demo experiences; account edits are not server-backed.
- The sign-in and sign-up forms accept any browser-valid input and create only a temporary demo identity.
- The selected language is also persisted in local storage.

These demo behaviors are not a security or persistence boundary. A browser can change client state; the server must independently authenticate users and validate every write.

## Suggested architecture

Keep the React app as a client of a separate API service:

```text
Browser (React/Vite)  ── HTTPS / JSON ──>  API service  ──>  database
          │                                      │
          └── optional live auction updates <────┘
```

The API owns user identity, authorization, catalog data, auction deadlines, bid acceptance, favorite persistence, and any future payment or order workflow. The frontend renders server responses and reports server errors; it must not calculate authoritative auction outcomes.

Use a configurable API base URL such as `VITE_API_BASE_URL` for the public API origin. Vite variables are embedded in client bundles: **never put passwords, private API keys, signing secrets, or database credentials in `VITE_*` variables.**

## Suggested API contract

The following is a starting point, not an existing API. The backend team can adapt the paths, provided equivalent behavior and response data are available.

### Catalog and product details

| Method | Suggested path | Purpose |
|---|---|---|
| `GET` | `/api/v1/lots` | Return auction lots for the grid |
| `GET` | `/api/v1/lots/{lotId}` | Return one lot and its detail/specification data |
| `GET` | `/api/v1/categories` | Return categories and optional lot counts |

Suggested query parameters for the lots endpoint:

| Parameter | Example | Meaning |
|---|---|---|
| `q` | `vintage watch` | Search across approved catalog fields |
| `category` | `watches` | Filter by a stable category ID, not its translated label |
| `sort` | `ending_soon` or `most_bids` | Stable sort key |
| `page` | `1` | One-based page number |
| `pageSize` | `24` | Bounded page size |
| `locale` | `vi` | Preferred translated content, when available |

Example response:

```json
{
  "items": [
    {
      "id": "lot_01J...",
      "slug": "heritage-automatic-1968",
      "title": "Heritage Automatic, 1968",
      "category": { "id": "watches", "name": "Watches" },
      "condition": "Vintage · Excellent · 1968",
      "currentBid": { "amount": 1240, "currency": "USD" },
      "bidCount": 18,
      "endsAt": "2026-11-12T12:15:00Z",
      "status": "active",
      "seller": { "id": "seller_123", "displayName": "Morrow & Co.", "verified": true },
      "images": [
        { "url": "https://cdn.example.com/lot-01/main.jpg", "alt": "Silver automatic wristwatch" }
      ],
      "translations": {
        "vi": { "title": "Đồng hồ tự động Heritage, 1968" }
      }
    }
  ],
  "page": 1,
  "pageSize": 24,
  "total": 248
}
```

Use stable IDs for categories and products. Product content can be returned in the requested locale, or as canonical content plus a translation map. If content is missing in the selected locale, return the default content explicitly or allow the frontend's documented English fallback.

Use absolute UTC `endsAt` timestamps instead of returning a remaining-duration string. The client can display the time remaining, while the server determines whether the auction is still open. Keep `amount` numeric and `currency` explicit; locale formatting is presentation only and must not imply currency conversion.

Product detail responses should additionally include the story/provenance, material, dimensions, origin/era, included items, condition report, and all gallery images needed by `/product/:id`.
For a real shipment experience, return shipping availability, applicable cost, dispatch/delivery estimates, and tracking status from the backend or shipping service. The current frontend's free-shipping statement and delivery estimate are static demo content and must not be presented as a verified promise.

### Authentication and account

| Method | Suggested path | Purpose |
|---|---|---|
| `POST` | `/api/v1/auth/signup` | Create an account |
| `POST` | `/api/v1/auth/login` | Authenticate an existing account |
| `POST` | `/api/v1/auth/logout` | End the current session |
| `GET` | `/api/v1/auth/me` | Return the current authenticated user |

Example signup request:

```json
{
  "name": "Taylor",
  "email": "taylor@example.com",
  "password": "submitted only over HTTPS"
}
```

Example authenticated-user response:

```json
{
  "user": {
    "id": "user_123",
    "displayName": "Taylor",
    "email": "taylor@example.com"
  }
}
```

The backend should use a well-maintained password hashing implementation and enforce signup, login, and recovery policies server-side. Prefer a `Secure`, `HttpOnly`, appropriately `SameSite` session cookie over storing bearer or refresh tokens in browser local storage. If cross-origin cookies are used, configure an explicit allowed origin and credentials policy; do not combine credentialed requests with wildcard CORS. Protect state-changing cookie-authenticated requests against CSRF as required by the chosen deployment.

Sign-up and login responses must not reveal whether an unrelated email exists beyond the intended product flow. Do not send passwords, session identifiers, or sensitive account data to logs or analytics.

### Favorites

| Method | Suggested path | Purpose |
|---|---|---|
| `GET` | `/api/v1/me/favorites` | Return the authenticated user's saved lot IDs |
| `PUT` | `/api/v1/me/favorites/{lotId}` | Save a lot; idempotent |
| `DELETE` | `/api/v1/me/favorites/{lotId}` | Remove a saved lot |

Favorites can be made available to guests in local UI state, but server persistence should require an authenticated user. Define whether guest favorites are merged after sign-in before implementing that behavior.

### Bidding

| Method | Suggested path | Purpose |
|---|---|---|
| `GET` | `/api/v1/lots/{lotId}/bids` | Return bid history appropriate for public display |
| `POST` | `/api/v1/lots/{lotId}/bids` | Submit a bid for the authenticated user |

Example request:

```json
{
  "amount": 1265,
  "idempotencyKey": "a-client-generated-unique-request-id"
}
```

Example accepted response:

```json
{
  "bid": { "id": "bid_456", "amount": 1265, "createdAt": "2026-11-12T10:45:00Z" },
  "auction": {
    "currentBid": { "amount": 1265, "currency": "USD" },
    "bidCount": 19,
    "endsAt": "2026-11-12T12:15:00Z",
    "status": "active"
  }
}
```

The server must atomically validate auction state, current time, authenticated bidder, currency, bid increment, and minimum acceptable amount before recording a bid. It must return the authoritative updated auction state. Do not rely on a client-supplied amount, client countdown, disabled button, or UI state as proof that a bid is valid. Use idempotency keys or an equivalent retry strategy so network retries cannot create duplicate bids. Decide and document anti-sniping/auction-extension rules before implementing them.

An optional WebSocket or Server-Sent Events stream can later publish accepted bid and auction-state changes. The UI should still refresh from the API after reconnecting and must treat the API as authoritative.

## Error response convention

Choose one consistent error shape for all endpoints. For example:

```json
{
  "error": {
    "code": "BID_TOO_LOW",
    "message": "The minimum next bid is 1265 USD.",
    "fieldErrors": {}
  }
}
```

Suggested HTTP status usage:

- `400` for malformed requests.
- `401` for missing or expired authentication.
- `403` for an authenticated user who is not authorized.
- `404` for an unavailable lot or resource.
- `409` for auction-state conflicts such as an ended auction or stale bid.
- `422` for validly shaped but unacceptable field values.
- `429` for rate limits.
- `5xx` for unexpected server errors.

Return safe messages that can be shown to users and avoid exposing stack traces or internal details. The frontend should distinguish validation, authentication, auction-conflict, rate-limit, and service errors rather than turning a failed request into a success-shaped demo update.

## Frontend integration sequence

This is a handoff plan for a future implementation; it does not change the frontend now.

1. **Agree on contracts.** Confirm stable IDs, pagination/filtering, translation fallback, currency rules, authentication/session strategy, auction states, bid increments, errors, and CORS/deployment origins.
2. **Configure the API origin.** Add a non-secret `VITE_API_BASE_URL` for local and deployed frontend environments. Keep secrets exclusively in backend configuration.
3. **Add a small API client.** Centralize base URL, JSON handling, credentials policy, and error parsing. Avoid placing fetch logic in each card/component.
4. **Replace catalog fixtures.** Load lots and product detail by ID; add loading, empty, retry, and not-found states. Keep canonical category IDs separate from translated names.
5. **Replace demo identity.** On app startup call `/auth/me`; connect login, signup, and logout to the auth endpoints. Show server validation and session errors. Preserve the requested product route after login.
6. **Replace favorite state.** Load favorites for authenticated users and update the UI after the API confirms a change. Define guest-favorite merge behavior separately.
7. **Replace bid state.** Submit only to the bid endpoint, then render the returned auction state. Handle `401`, `409`, and `429` explicitly.
8. **Use server time and auction state.** Render countdowns from `endsAt`; synchronize periodically or use an optional live update channel. Never accept bids after the server marks the auction closed.
9. **Validate deployment.** Test deep links such as `/product/{id}`, API CORS/cookies, locale fallback, concurrent bids, retry/idempotency behavior, and mobile error/loading states.
10. **Remove demo-only signals.** Remove demo signup/sign-in success and client-only bid confirmations once real services are connected.

## Frontend acceptance checklist for a later integration

- [ ] Direct navigation and refresh on `/product/:id` load API-backed detail.
- [ ] Search, category filters, sort, and pagination use stable server data and keep the selected UI state coherent.
- [ ] Locale changes update presentation while API IDs and category filters remain locale-independent.
- [ ] Language preference continues to use `found-language`; account/session data is not stored there.
- [ ] Expired sessions return users to sign-in and preserve the intended destination.
- [ ] A guest cannot make a successful bid by manipulating browser state.
- [ ] A stale, too-low, duplicate, or late bid displays a clear server error and authoritative current bid.
- [ ] Favorite changes survive refresh for authenticated users.
- [ ] Loading, no-results, offline, timeout, rate-limit, and server-error states are visible and recoverable.
- [ ] No server credentials or private secrets are included in the frontend bundle.

## Out of scope until separately agreed

Payments, winning-bid checkout, shipping labels, refunds, seller onboarding, moderation, admin tools, email/SMS notifications, identity verification, and legal/compliance requirements are not part of the current frontend demo or the contract suggestions above. Define their ownership and workflows before adding them.
