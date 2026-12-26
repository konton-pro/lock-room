# Authentication v2 (OPAQUE)

Lock Room v2 authenticates with [OPAQUE, RFC 9807](https://www.rfc-editor.org/rfc/rfc9807.html). The master password never leaves the device. The API stores an OPAQUE registration record, not a password hash. It never receives the `export_key`, the raw vault key or the recovery key.

## Building blocks

| Item | Choice |
| --- | --- |
| Library | `@serenity-kit/opaque` 1.1.0 (opaque-ke 4), pinned in both workspaces |
| Suite | ristretto255, SHA-512, 3DH, Argon2id key stretching |
| Client key stretching | Argon2id with 19 MiB, 2 iterations and 1 lane, the [OWASP minimum](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html#argon2id). About 40 ms on a desktop, so it stays fast on low-end phones. It is fixed for every v2 credential: changing it later makes every existing login fail, so a new profile needs a credential version and re-registration |
| Credential identifier | The account id (`users.cuid`). It never changes, so an email change keeps the credential |
| RFC vectors | `docs/opaque-spike/rfc-vectors` runs the official vectors in Bun and in the browser |

### Key hierarchy

```
master password ──OPAQUE──▶ export_key (client only)
export_key ──HKDF-SHA-256("lock-room/v2/vault-key-wrap")──▶ wrap key (AES-256-GCM, non-extractable)
wrap key + AAD "lock-room:v2:<account id>" ──▶ wrappedVaultKey (stored by the API)
vault key ──▶ entry titles and contents (unchanged from v1)
recovery key ──▶ second copy of the vault key (unchanged from v1)
```

The `session_key` is shared with the server, so it never protects the vault. The client uses the `export_key` only after `finishLogin` authenticates the server.

In the browser, the vault key is a non-extractable `CryptoKey` held in memory and persisted as a non-extractable handle in IndexedDB so reloading or reopening a tab within the configured auto-lock window does not require signing in again. Nothing about it is written to `sessionStorage` or `localStorage`. Auto-lock expiration, logging out or rotating the vault deletes it from memory and IndexedDB.

## Endpoints

All bodies are JSON. The v2 schemas are strict: any unknown field, including `password`, `currentPassword` or `newPassword`, is rejected with `422`. OPAQUE messages are base64url strings.

| Method | Path | Body | Response | Auth |
| --- | --- | --- | --- | --- |
| POST | `/v2/auth/register/start` | `email`, `registrationRequest` | `flowId`, `accountId`, `registrationResponse` | No |
| POST | `/v2/auth/register/finish` | `flowId`, `name`, `registrationRecord`, `wrappedVaultKey`, `wrappedVaultKeyIv`, recovery payload, `recoveryKeyHash` | `201` | No |
| POST | `/v2/auth/login/start` | `email`, `startLoginRequest` | `flowId`, `loginResponse`, or `{ legacy: true }` | No |
| POST | `/v2/auth/login/finish` | `flowId`, `finishLoginRequest` | `accountId`, `name`, `vaultVersion`, `wrappedVaultKey`, `wrappedVaultKeyIv` and a session cookie, or `{ twoFactorRequired: true, flowId }` | No |
| POST | `/v2/auth/login/two-factor` | `flowId`, `code` | Same as a finished login, plus `failedCodes` | No |
| POST | `/v2/auth/upgrade/start` | `registrationRequest` | `flowId`, `accountId`, `registrationResponse` | v1 session |
| POST | `/v2/auth/upgrade/verify` | `flowId`, credential, `startLoginRequest` | `loginResponse` | v1 session |
| POST | `/v2/auth/upgrade/commit` | `flowId`, `finishLoginRequest` | `204` | v1 session |
| POST | `/v2/auth/upgrade/status` | — | `{ status: "committed" \| "pending" }` | Session |
| POST | `/v2/auth/reauth/start` | `startLoginRequest` | `flowId`, `loginResponse` | v2 session |
| POST | `/v2/auth/reauth/finish` | `flowId`, `finishLoginRequest`, optional `registrationRequest` | `reauthId`, and `registrationResponse` when requested | v2 session |
| GET | `/v2/auth/two-factor` | — | `enabled`, `backupCodesLeft` | Session |
| POST | `/v2/auth/two-factor/setup` | `reauthId` | `secret`, `uri` | v2 session |
| POST | `/v2/auth/two-factor/enable` | `code` | `backupCodes` | v2 session |
| POST | `/v2/auth/two-factor/backup-codes` | `code` | `backupCodes` | v2 session |
| POST | `/v2/auth/two-factor/disable` | `code` | `204` | v2 session |
| POST | `/v2/auth/change-password/prepare` | `reauthId` | Encrypted vault snapshot | v2 session |
| POST | `/v2/auth/change-password` | `changeId`, `reauthId`, credential, recovery payload, `recoveryKeyHash`, `entries` | `204` | v2 session |
| POST | `/auth/change-password/status` | `changeId`, `previousVersion` | `{ status: "committed" \| "unchanged" }` | Session |
| POST | `/v2/recovery/reset/start` | `email`, `recoveryKeyHash`, `registrationRequest` | `flowId`, `accountId`, `registrationResponse` | No |
| POST | `/v2/recovery/reset/finish` | `flowId`, `vaultVersion`, credential, recovery payload | `204` | No |

Every step is stored in `opaque_flows`. Each step is bound to its purpose, account and session where one exists, and can be used once. The steps expire after 60 seconds for login, 5 minutes for re-authentication and the two-factor step, and 10 minutes for registration, upgrade and recovery. A wrong, replayed, expired or foreign proof returns `401` or `403`, creates no session and changes nothing.

Unknown emails receive a fake `loginResponse` built from the server setup, as the RFC describes. `{ legacy: true }` tells the client that an account still uses v1. This reveals that the email exists, which the v1 registration route already does.

## Two-factor authentication

Optional, for v2 accounts. It uses TOTP (RFC 6238: SHA-1, 6 digits, 30 seconds), so any authenticator app works.

- **Setup:** a fresh OPAQUE proof of the master password is required, so an open session alone cannot lock the owner out. The secret stays inactive until the first valid code.
- **Sign-in:** after the password is proven, the API returns only a 5-minute challenge. The session cookie and the wrapped vault key are sent once the code is accepted. The `export_key` stays in the browser's memory in the meantime.
- **Codes:** one step of clock drift is accepted either way, and a code never works twice. Five wrong codes in a row lock two-factor checks on the account, whatever the IP address: 15 minutes the first time, 1 hour the second and 24 hours from then on, until a valid code is accepted. The `429` for a lock carries `retryAfterSeconds`; the per-minute rate limit does not. Only someone with the master password or an open session can reach that check. They can keep the owner locked out this way, and the recovery key is the way back in.
- **Alert:** a finished two-factor sign-in returns `failedCodes`, the wrong codes entered since the last accepted one. If any were not typed in that sign-in, the client asks the owner whether it was them and points to the master password change.
- **Backup codes:** 10 single-use codes, shown once. Replacing them or turning two-factor off needs an authenticator or backup code.
- **Recovery key:** a reset with the recovery key turns two-factor off in the same transaction. This is deliberate, so losing the phone does not mean losing the vault. It also means that whoever holds the recovery key can bypass two-factor.
- **Quick PIN:** unlocking with the PIN reuses a session that already passed two-factor, so it does not ask for a code.

The secret is encrypted with `SERVER_MASTER_KEY`. Backup codes are stored as HMACs keyed from it. If `SERVER_MASTER_KEY` is lost, neither can be checked.

Two-factor protects the sign-in, not the encryption. It does not make a stolen database harder to attack offline.

## Browser extension access

The extension has its own routes, sign-in and session. They are off until `EXTENSION_ORIGINS` lists the extension's origin, and clearing it turns them off again at once, including for tokens already issued.

| Browser | Origin |
| --- | --- |
| Firefox, Zen | `moz-extension://lock-room` |
| Chromium browsers | `chrome-extension://<id>` |

Firefox gives each installation a random origin, which cannot be listed here. The extension therefore replaces it with the fixed one above, only on its own requests to the API.

- **Read and add only:** an extension token can only list entries, read one, add one and sign out. No extension route changes or deletes an entry, and the token is refused on every other route, so it cannot reach the master password, the recovery key or two-factor.
- **Limits on new entries:** each account can add 10 entries a minute from the extension, counted across sign-ins and kept in memory by each API process. Entries have a size limit, must use the current format and need the current `X-Vault-Version`, as on the site.
- **Separate session:** the site's cookie does not work on the extension routes. Each account has one site session and one extension session, and signing in to one does not end the other.
- **Sign-in:** the same OPAQUE exchange, rate limits, two-factor code and account lock as the site. The entries stay encrypted with the vault key, so a stolen token alone reveals no contents. It could still add junk entries, which the site can delete.
- **Origin:** requests with any other origin are refused, which keeps other sites out. `Origin` is required on every `POST`. A `GET` may omit it, because browsers can leave it out of an extension's `GET`, but it still needs a token.
- **Token storage:** the database keeps only a hash of the token, made differently from the site's. An API version that does not know about the extension therefore never accepts the token as a site session after a rollback.
- **Binding:** as on the site, using the token from another network or browser ends it.
- **Ending it:** **Settings → Security** shows the connection and has a disconnect button (`DELETE /v2/auth/extension`). A master password change, a recovery reset and turning on two-factor end it too.

`Origin` stops other sites. It does not stop a script outside the browser, or another extension that the user allowed to access the API's address, because both can send any origin. No server check can prove that a caller is the real extension, because anything shipped in it can be read. Such a caller still needs a token, or the master password and the two-factor code if it is on, and gets less access than the site gives. For the same reason, the extension must not contain a secret.

### Choosing who can use it

By default, every account can use the extension. Setting `EXTENSION_ACCESS_SECRET` (32 characters or more) limits it to the accounts in the `extension_access` table:

- **Without access:** the extension can still sign in and out, but the entry routes answer `402`. The site is never affected. A shorter secret is treated as a mistake: it turns the extension off and leaves the site running.
- **Giving access by hand:** in the API container, run `bun run extension:access grant <email>`. `revoke` takes it away. Both work at once, without a restart.
- **From another service:** a separate service, such as one that takes payments, can add accounts to the table with a database role that reaches nothing else. The extension gets a ticket for it from `POST /extension/access-ticket`: `<account id>.<expiry>.<signature>`. The signature is the base64url HMAC-SHA256 of `lock-room:extension-access:v1:<account id>.<expiry>`, with the secret as the key. It lasts five minutes, only names the account and opens nothing in this API.

Migration `0011_extension_access` creates the table. The API reads it only when the secret is set, so you can deploy first and run `bunx drizzle-kit migrate` in the new container afterwards. Give access to the accounts that need it before setting the secret.

### Finding the login for a site

The extension needs to know which login belongs to the open site without decrypting every entry. The encrypted header therefore has a `site` field with the host of a login's address, such as `github.com`. It is empty for other entries and for logins without an address. The server cannot read it.

`site` is optional and the header stays at version 2, so older tabs and releases ignore it. Entries saved without it get it while the dashboard is open, one every 3 seconds, and only if `EXTENSION_ORIGINS` is set. Each update sends `expectedHeaderIv`, the IV of the header it read, and the API answers 409 if the entry changed meanwhile, so it never undoes an edit. Only one tab does this at a time, and it waits while a password change is open in any tab, because an entry updated after the change began would make it fail.

CSV imports used to save a login as plain text: `URL: …`, then `Username: …` and `Password: …` on their own lines, then the rest. They now save a login entry. The older ones are not rewritten, but they do get a `site`, so the extension must read that text the same way as `parseImportedLogin` in `lock-room-front/src/lib/vault-body.ts`.

The host is only for finding entries. Before filling anything in, the extension must check the full address in the entry's body.

## Upgrading v1 accounts

No account switches to v2 until a new OPAQUE login against the candidate credential succeeds and the client has proven that it opens the same vault.

1. The user signs in with v1. This sends the password to the API one last time and is only possible while `LEGACY_LOGIN_ENABLED=true`.
2. The browser opens the existing vault key from the v1 PBKDF2 wrap.
3. It registers OPAQUE and wraps the same vault key with the new `export_key`. The API stores this as a pending candidate. The v1 credential is untouched.
4. The user types the password again. The browser runs an independent OPAQUE login against the candidate, unwraps the vault key, compares it with the open key and decrypts every entry header in batches. Entries are not rewritten, so the API test checks that ids and ciphertexts stay identical.
5. The commit runs under a row lock. It checks the session, the login proof and the v1 credential, then activates v2. In the same transaction it removes the v1 hash and PBKDF2 wrap, deletes pending flows and revokes other sessions. The recovery key copy and entries are kept.
6. If the commit response is lost, the client asks `/v2/auth/upgrade/status`. Starting the upgrade again in another tab invalidates the older attempt. Cancelling or letting the flow expire leaves the v1 account as it was.

Users without the password can migrate with their recovery key through `/v2/recovery/reset`, which never sends a password.

## Server secrets

`OPAQUE_SERVER_SETUP` holds the OPRF seed and the server's long-term key pair. It is read from the environment, never from the database, and is independent of `SERVER_MASTER_KEY`. In production, the API refuses to start without it.

Generate it once:

```bash
bun -e "import * as o from '@serenity-kit/opaque'; await o.ready; console.log(o.server.createSetup())"
```

- Back it up separately from the database, for example in a password manager or secrets vault with restricted access.
- If it is lost, every v2 login fails. The only way back is a reset with each user's recovery key.
- It cannot be rotated in place. A new setup requires every user to register again.
- Version it with the deployment, so a database restore is always paired with the setup that was live when the backup was taken.

### Restore drill

Run this in an isolated environment before the pilot and after any change to backups:

1. Restore the latest database backup into a fresh PostgreSQL instance.
2. Start the API with the matching `OPAQUE_SERVER_SETUP` and `SERVER_MASTER_KEY`.
3. Sign in with a v2 test account and open one entry.
4. Run a recovery reset on a second test account.
5. Confirm that revoked sessions and v1 credentials removed before the backup do not come back.

## Legacy login flag

`LEGACY_LOGIN_ENABLED` defaults to `true`, so existing accounts can sign in once and migrate. Set it to `false` only after every v1 account has migrated. Users without a recovery key would otherwise be locked out. When it is off, `/auth/login`, `/auth/register` and the v1 recovery reset return `403`, and v1 users can only migrate through recovery. The client never retries a failed v2 login against v1. It uses v1 only after the server answers `{ legacy: true }`.

## Limits of the web client

OPAQUE keeps the password away from the server. It cannot protect against code running in the page.

- **Compromised JavaScript** (a malicious dependency, a tampered build or a compromised host) can read what the user types and the unlocked vault key. Pin dependencies, review lockfile changes and deploy from a trusted pipeline.
- **XSS** has the same reach. The production server sends a strict Content Security Policy with a nonce per request. Only same-origin scripts carrying the nonce run, along with WebAssembly for OPAQUE. It also blocks framing, `<base>` changes and plugins.
- **Browser extensions** with page access, and keyloggers, are out of scope.
- **Database leak:** the attacker needs the OPAQUE records and the server setup to start an offline guessing attack, and each guess costs one Argon2id run.
- **Logs:** the API does not log request bodies for `/auth`, `/recovery` and `/v2`. It also redacts OPAQUE messages and wrapped keys everywhere else. Keep request bodies out of reverse proxy logs too.

## Contingency plan

| Situation | Action |
| --- | --- |
| A vault key mismatch, lost access or a failed restore is reported | Set `LEGACY_LOGIN_ENABLED=false` to pause new upgrades. v2 logins keep working, but v1 users cannot sign in until it is back on. Investigate before resuming |
| A release must be rolled back | Roll back only to a version that serves v2 accounts, which means this release or later. Never restore a schema without the v2 columns. Versions before two-factor (v2.10.0 and earlier) ignore it and open a session with the master password alone, so once anyone has turned it on, roll back only to a version that supports it. If there is no such version, warn those users first. Their two-factor settings stay in the database and apply again after the update |
| The database must be restored | Restore it together with the matching `OPAQUE_SERVER_SETUP`. Follow the restore drill |
| `OPAQUE_SERVER_SETUP` is lost | Restore it from the separate backup. If that is impossible, v2 users must reset with their recovery key |

During the pilot, track only counts, latency, unlock failures and incomplete upgrades. Do not log or report entry data or OPAQUE messages.

## Before general release

- Independent security review of the v2 flows.
- Restore drill completed.
- Recovery authorization still relies on `recoveryKeyHash`, which is a reusable value. Replace it with a single-use proof of possession of the recovery key before disabling v1.
- Set `LEGACY_LOGIN_ENABLED=false`, then retire the v1 routes and columns once all accounts have migrated, and handle old backups that still contain v1 hashes.
