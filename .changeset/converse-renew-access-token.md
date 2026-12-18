---
'@coveo/converse': minor
---

Renew an expired access token on a live session with the new `renewAccessToken` option of `createSession` and `createPrivateSession`.

- Before a request, the session renews a JWT that expires within 60 seconds. Log-only and page actions are sent at once instead, so they survive a navigation.
- When the endpoint rejects a request's token with a `401` or `419` before streaming, the session renews it and sends the request once more, so the turn, `initialize` or action doesn't fail.
- The new token must belong to the same caller: the endpoint refuses another caller's token with a `403`, which is never renewed.
- The session now reads `accessToken` once, when it is created, so a getter on the configuration no longer replaces the token: use `renewAccessToken`.
