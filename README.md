# Lock Room

A secure vault for storing and sharing secrets with dual-layer end-to-end encryption.

**Hosted version:**
- Frontend: [lockroom.konton.pro](https://lockroom.konton.pro)
- API: [lockroom.api.konton.pro](https://lockroom.api.konton.pro)

---

## What is Lock Room?

Lock Room is a personal vault for passwords, API keys, notes and secrets. The browser encrypts entry titles and contents before uploading them. The API receives passwords for authentication, so the backend must be trusted and deployed over HTTPS.

---

## How Encryption Works

Lock Room uses a **dual-layer encryption** model: every piece of data is encrypted twice — once by the client (browser), once by the server.

### Layer 1 — Client-Side (Browser)

All encryption happens in the browser using the native **Web Cryptography API (SubtleCrypto)**.

- **Algorithm**: AES-256-GCM
- **Key Derivation**: PBKDF2 with 600,000 iterations + SHA-256
- Your password is used to derive a key, which encrypts a randomly generated **Master Key**
- The Master Key is what actually encrypts/decrypts your vault entries
- The browser sends the wrapped Master Key and the API stores a password hash for authentication

### Layer 2 — Server-Side

When the client sends encrypted data, the server re-encrypts it with its own key (`SERVER_MASTER_KEY`) before storing in the database.

- **Algorithm**: AES-256-GCM (Node.js `crypto` module)
- When you retrieve data, the server decrypts its layer and returns the client-encrypted blob, which your browser then decrypts with your Master Key

### Recovery Key

During registration, a **256-bit recovery key** is generated. This key:
- Is shown once and must be saved by the user
- Encrypts a copy of your Master Key on the server (double-encrypted with Layer 2)
- Allows account recovery if you forget your password

### Changing your master password

Open the account menu in the dashboard and choose **Settings → Security**. Enter the current password, the new password and its confirmation. The browser creates independent vault and recovery keys and re-encrypts every entry with fresh IVs. Save the replacement recovery key offline and keep the old one until the change succeeds.

The API commits the new password hash, wrapped keys, re-encrypted entries and revocation of other sessions in one PostgreSQL transaction. An edit made while the browser is working invalidates the snapshot. If the response is lost, **Check status** waits for an in-flight transaction or cancels a pending change before allowing a retry.

Apply migration `0007_password_change` before deploying the API and frontend together. The browser limits the serialized upload to 16 MiB. Configure the reverse proxy accordingly. After rotation, clients must send the login response's `vaultVersion` in `X-Vault-Version` on vault writes and recovery-key storage. Recovery resets pass the version returned by verification in the JSON body.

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
| POST | `/auth/register` | Register a new account | No |
| POST | `/auth/login` | Start a session and receive the encrypted master key | No |
| POST | `/auth/change-password/prepare` | Verify the current password and fetch the encrypted snapshot | Session |
| POST | `/auth/change-password` | Commit the complete replacement vault | Session |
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
bun run format
bunx drizzle-kit generate   # generate migration from schema changes
bunx drizzle-kit migrate    # apply migrations

# Frontend
pnpm test
pnpm lint
pnpm check   # format + lint fix
```

---

## Security Notes

- Passwords reach the API over HTTPS. Keep request bodies out of reverse proxy and application logs. The raw vault and recovery keys stay in the browser.
- PBKDF2 with 600,000 iterations makes brute-force attacks against your password expensive
- AES-256-GCM provides authenticated encryption — tampered ciphertext will fail to decrypt
- Rate limiting on auth endpoints mitigates credential stuffing
- All requests are XSS-sanitized on the server side
- If you lose your password **and** your recovery key, your data cannot be recovered

---

## License

MIT
