# Lock Room

A secure vault for storing and sharing secrets with dual-layer end-to-end encryption.

**Hosted version:**
- Frontend: [lockroom.konton.pro](https://lockroom.konton.pro)
- API: [lockroom.api.konton.pro](https://lockroom.api.konton.pro)

---

## What is Lock Room?

Lock Room is a personal vault for passwords, API keys, notes and secrets. The browser encrypts entry titles and contents before uploading them. Authentication uses OPAQUE (RFC 9807), so the master password never leaves the device. See [Authentication v2](docs/auth-v2.md).

---

## How Encryption Works

Lock Room uses a **dual-layer encryption** model: every piece of data is encrypted twice — once by the client (browser), once by the server.

### Layer 1 — Client-Side (Browser)

All encryption happens in the browser using the native **Web Cryptography API (SubtleCrypto)**.

- **Algorithm**: AES-256-GCM
- **Key Derivation**: PBKDF2 with 600,000 iterations + SHA-256
- A randomly generated **Master Key** (the vault key) encrypts and decrypts your vault entries
- OPAQUE gives the browser an `export_key` that only it knows. HKDF turns it into an AES-256-GCM key that wraps the Master Key, bound to your account id
- The API stores the OPAQUE registration record and the wrapped Master Key. It never sees the password or the raw key
- Accounts created before v2 used PBKDF2 (600,000 iterations) and a password hash. They upgrade on their next sign-in, see [Authentication v2](docs/auth-v2.md)

### Layer 2 — Server-Side

When the client sends encrypted data, the server re-encrypts it with its own key (`SERVER_MASTER_KEY`) before storing in the database.

- **Algorithm**: AES-256-GCM (Node.js `crypto` module)
- When you retrieve data, the server decrypts its layer and returns the client-encrypted blob, which your browser then decrypts with your Master Key

### Recovery Key

During registration, a **256-bit recovery key** is generated. This key:
- Is shown once and must be saved by the user
- Encrypts a copy of your Master Key on the server (double-encrypted with Layer 2)
- Allows account recovery if you forget your password

### Two-factor authentication

Open **Settings → Security** to ask for a code from an authenticator app at every sign-in with the master password. Setup asks for the master password, shows a QR code drawn in the browser and gives you 10 single-use backup codes. Resetting the password with the recovery key turns two-factor off. See [how it works](docs/auth-v2.md#two-factor-authentication).

Apply migration `0009_two_factor` together with the API release: sign-in reads the new table.

### Browser extension access

The API has routes for a browser extension, with their own sign-in and session. They can read entries and add new ones, but not change or delete them. They stay off until `EXTENSION_ORIGINS` lists the extension. See [what they allow](docs/auth-v2.md#browser-extension-access).

This API version reads a new column on every signed-in request, even with the extension off, so the column must exist **before** you deploy. The running container does not have migration `0010_extension_sessions` yet, so running `drizzle-kit migrate` there does nothing. To update an existing installation:

1. Run this on the production database. The previous version keeps working with it:

   ```sql
   ALTER TABLE "user_sessions" ADD COLUMN IF NOT EXISTS "client" varchar(16) DEFAULT 'web' NOT NULL;
   ```

2. Deploy the new version.
3. Run `bunx drizzle-kit migrate` in the new API container, which records the migration as applied.
4. To turn the extension on, set `EXTENSION_ORIGINS=moz-extension://lock-room` on the API and restart it.

### Changing your master password

Open the account menu in the dashboard and choose **Settings → Security**. Enter the current password, the new password and its confirmation. v2 accounts prove the current password with a fresh OPAQUE login, so neither password is sent. The browser creates independent vault and recovery keys and re-encrypts every entry with fresh IVs. Save the replacement recovery key offline and keep the old one until the change succeeds.

The API commits the new credential, wrapped keys, re-encrypted entries and revocation of other sessions in one PostgreSQL transaction. An edit made while the browser is working invalidates the snapshot. If the response is lost, **Check status** waits for an in-flight transaction or cancels a pending change before allowing a retry.

Apply migrations `0007_password_change` and `0008_opaque_auth` before deploying the API and frontend together. The browser limits the serialized upload to 16 MiB. Configure the reverse proxy accordingly. After rotation, clients must send the login response's `vaultVersion` in `X-Vault-Version` on vault writes. Recovery resets pass the version returned by verification in the JSON body.

---

## Tech Stack

| | Technology |
|---|---|
| **Backend Runtime** | Bun |
| **Backend Framework** | Elysia |
| **Database** | PostgreSQL |
| **ORM** | Drizzle ORM |
| **Authentication** | HttpOnly session cookie |
| **Frontend Framework** | React 19 |
| **Router** | TanStack Router |
| **Data Fetching** | TanStack Query |
| **Styling** | Tailwind CSS |
| **Encryption** | Web Crypto API (client), Node.js crypto (server) |

---

## API

The API is publicly accessible at `https://lockroom.api.konton.pro`.

> Swagger documentation is only available in development (`NODE_ENV !== "production"`). To explore the API locally, run the server in dev mode and access `http://localhost:3001/docs`.

### Endpoints

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/v2/auth/register/start`, `/finish` | Register with OPAQUE | No |
| POST | `/v2/auth/login/start`, `/finish` | Sign in with OPAQUE and receive the wrapped master key | No |
| POST | `/v2/auth/login/two-factor` | Finish a sign-in with an authenticator or backup code | No |
| GET, POST | `/v2/auth/two-factor`, `/v2/auth/two-factor/*` | Check, set up and turn off two-factor authentication | Session |
| POST | `/extension/login/*`, `/extension/logout` | Sign the browser extension in and out. Off unless `EXTENSION_ORIGINS` is set | No, Extension token |
| GET | `/extension/vault`, `/extension/vault/:id` | Read encrypted entries from the extension | Extension token |
| POST | `/extension/vault` | Add an encrypted entry from the extension, up to 10 a minute | Extension token |
| GET, DELETE | `/v2/auth/extension` | See and end the extension's connection | Session |
| POST | `/v2/auth/upgrade/*` | Move a v1 account to OPAQUE | Session |
| POST | `/v2/auth/reauth/*`, `/v2/auth/change-password/*` | Change the master password of a v2 account | Session |
| POST | `/v2/recovery/reset/start`, `/finish` | Reset the password with the recovery key | No |
| POST | `/auth/register`, `/auth/login` | Legacy v1, only while `LEGACY_LOGIN_ENABLED=true` | No |
| POST | `/auth/change-password/prepare`, `/auth/change-password` | Legacy v1 password change | Session |
| POST | `/auth/change-password/status` | Confirm the commit or cancel a pending change | Session |
| POST | `/vault` | Create a vault entry | Session |
| GET | `/vault` | List all vault entries (headers only) | Session |
| GET | `/vault/:id` | Get a single vault entry | Session |
| DELETE | `/vault/:id` | Delete a vault entry | Session |

**Rate limits:**
- Auth endpoints: 5 requests/minute per user
- Global: 100 requests/minute per IP

---

## Self-Hosting

### Prerequisites

- Docker and Docker Compose
- A PostgreSQL database (external, not included in compose)
- A reverse proxy (Nginx, Caddy, Coolify, etc.)

### 1. Clone the repository

```bash
git clone https://github.com/your-user/lock-room.git
cd lock-room
```

### 2. Configure environment

```bash
cp .env.example .env
```

Edit `.env`:

```env
NODE_ENV=production

# Database
DATABASE_URL=postgres://user:password@host:5432/lockroom

# Ports
API_PORT=3001
FRONT_PORT=3000
HOST=0.0.0.0

# Security — generate these values, never use defaults
JWT_SECRET=change_me_to_a_long_random_string
SERVER_MASTER_KEY=<64-char hex string>   # openssl rand -hex 32
OPAQUE_SERVER_SETUP=<see below>           # keep outside the database, back it up separately
LEGACY_LOGIN_ENABLED=true                 # lets v1 accounts sign in and migrate; false once all have migrated

# Browser extension — moz-extension://lock-room for Firefox and Zen. Empty keeps its routes off.
# Keep comments off the line itself: Docker Compose would read one as the value.
EXTENSION_ORIGINS=

# CORS — set to your frontend domain
CORS_ALLOWED_ORIGINS=https://lockroom.yourdomain.com

# Rate limiting
MAX_REQUESTS_PER_MINUTE=100
MAX_AUTH_REQUESTS_PER_MINUTE=5

# Frontend
VITE_API_URL=https://api.lockroom.yourdomain.com
VITE_APP_TITLE="Lock Room"
```

**Generate `SERVER_MASTER_KEY`:**

```bash
openssl rand -hex 32
```

> `SERVER_MASTER_KEY` must be exactly 64 hexadecimal characters (32 bytes). Keep this secret — losing it means losing access to all stored data.

**Generate `OPAQUE_SERVER_SETUP`:**

```bash
cd lock-room-api && bun -e "import * as o from '@serenity-kit/opaque'; await o.ready; console.log(o.server.createSetup())"
```

> Losing `OPAQUE_SERVER_SETUP` breaks every v2 login until users reset with their recovery key. Back it up apart from the database and restore both together. See [Authentication v2](docs/auth-v2.md#server-secrets).

### 3. Run database migrations

Before starting the app, run migrations against your PostgreSQL database:

```bash
cd lock-room-api
bunx drizzle-kit migrate
```

Or, if you prefer to push the schema directly (development):

```bash
bunx drizzle-kit push
```

### 4. Start with Docker Compose

```bash
docker compose up -d
```

This starts:
- `lock-room-api` on `API_PORT` (default 3001)
- `lock-room-front` on `FRONT_PORT` (default 3000)

> **Note**: The default `docker-compose.yml` uses the `coolify` external Docker network. If you're not using Coolify, replace `external: true` in the networks section with a local network, or remove the network configuration entirely.

### 5. Configure reverse proxy

Point your domains to the running containers:

- `lockroom.yourdomain.com` → port 3000
- `api.lockroom.yourdomain.com` → port 3001

---

## Development

### Backend

```bash
cd lock-room-api
cp .env.example .env  # configure your local DB
bun install
bun run dev
```

### Frontend

```bash
cd lock-room-front
pnpm install
pnpm dev
```

### Useful commands

```bash
# Backend
bun run lint
bun run typecheck
bun run format
bunx drizzle-kit generate   # generate migration from schema changes
bunx drizzle-kit migrate    # apply migrations

# Frontend
pnpm test
pnpm lint
pnpm run typecheck
pnpm check   # format + lint fix
```

---

## Security Notes

- The master password, the raw vault key and the recovery key stay in the browser. Only the legacy v1 login, behind `LEGACY_LOGIN_ENABLED`, still sends a password. Keep request bodies out of reverse proxy logs
- OPAQUE uses Argon2id key stretching, so guessing a password from a stolen database is expensive and also needs the server setup
- The vault key is a non-extractable `CryptoKey` kept in memory and persisted in IndexedDB only within the configured auto-lock window. Auto-lock expiration, logging out or password rotation clears it everywhere
- The frontend sends a strict Content Security Policy with a nonce per request. Read the [limits of the web client](docs/auth-v2.md#limits-of-the-web-client)
- AES-256-GCM provides authenticated encryption — tampered ciphertext will fail to decrypt
- Rate limiting on auth endpoints mitigates credential stuffing
- All requests are XSS-sanitized on the server side
- If you lose your password **and** your recovery key, your data cannot be recovered

---

## Roadmap

### [v1.1 milestone](https://github.com/konton-pro/lock-room/milestone/1)

- [x] Edit vault entry content ([#5](https://github.com/konton-pro/lock-room/issues/5))
- [x] Change master password with atomic vault rotation ([#6](https://github.com/konton-pro/lock-room/issues/6))
- [x] OPAQUE authentication (RFC 9807) and zero-loss account migration ([#16](https://github.com/konton-pro/lock-room/issues/16))
- [x] Client-side password generator ([#9](https://github.com/konton-pro/lock-room/issues/9))
- [x] Dashboard title search with keyboard shortcuts ([#7](https://github.com/konton-pro/lock-room/issues/7))
- [x] Encrypted favorites and tags with dashboard filtering ([#8](https://github.com/konton-pro/lock-room/issues/8))
- [ ] Structured entry types — login, note, card, API key ([#10](https://github.com/konton-pro/lock-room/issues/10))
- [ ] Export and import vault — JSON, Bitwarden CSV and Chrome CSV ([#11](https://github.com/konton-pro/lock-room/issues/11))
- [ ] Auto-lock on inactivity and clipboard auto-clear ([#12](https://github.com/konton-pro/lock-room/issues/12))
- [x] Project roadmap in the README ([#13](https://github.com/konton-pro/lock-room/issues/13))

### Planned (v1.2)

- [x] Two-factor authentication (2FA)
- [ ] Active sessions overview and remote revocation
- [ ] Password breach checking
- [ ] Vault entry version history

---

## Releases

See [Release automation](docs/releases.md) for PR titles, versioning and release notes.

---

## License

MIT
