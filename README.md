<p align="center">
  <img src="icon.svg" alt="Nod Logo" width="21%">
</p>

# Nod on StartOS

> Everything not listed in this document should behave the same as upstream Nod.
> If a feature, setting, or behavior is not mentioned here, the upstream
> documentation is accurate and fully applicable — see the Documentation section of
> `instructions.md` for links.

## Table of Contents

- [Image and Container Runtime](#image-and-container-runtime)
- [Volume and Data Layout](#volume-and-data-layout)
- [File Models](#file-models)
- [Dependencies](#dependencies)
- [Network Access and Interfaces](#network-access-and-interfaces)
- [Installation and First-Run Flow](#installation-and-first-run-flow)
- [Actions](#actions)
- [Tasks](#tasks)
- [Health Checks](#health-checks)
- [Backups and Restore](#backups-and-restore)
- [Limitations and Differences](#limitations-and-differences)
- [Quick Reference for AI Consumers](#quick-reference-for-ai-consumers)

## Image and Container Runtime

Three images are built from the pinned `upstream-project` submodule by the Dockerfiles at
the repository root; PostgreSQL is the stock Alpine `postgres` image. All are x86_64 only.

| Image       | Source                 | Subcontainer    | Runs                                                                                 |
| ----------- | ---------------------- | --------------- | ------------------------------------------------------------------------------------ |
| `nod`       | `Dockerfile.server`    | `nod-sub`       | the Nod server, `tsx src/server/index.ts`, as `1000:1500`                            |
| `nod`       | `Dockerfile.server`    | `data-sub`      | the `data-ownership` and `ai-engine` oneshots                                        |
| `browser`   | `Dockerfile.browser`   | `browser-sub`   | upstream's browser worker, `node /app/worker.mjs`                                    |
| `workspace` | `Dockerfile.workspace` | `workspace-sub` | the `workspace-tools` oneshot, then the exec agent, `docker-shim/agent.mjs`, as root |
| `postgres`  | stock `postgres`       | `postgres-sub`  | PostgreSQL, listening on `127.0.0.1` only                                            |

The `nod` daemon starts after `postgres`, `browser` and `workspace` are healthy and the
`ai-engine` oneshot has finished. Before the workspace starts, `workspace-tools` restores `/home/node/.local/bin` as uid 1000,
replacing any link there that no longer leads to a folder. That oneshot waits up to two minutes for the engine chosen in
**Connect Local Services** to answer, because Nod checks it only once, as it starts.

### The stand-in `docker` command

Nod runs its tools with `docker exec` into `nod-workspace` and `nod-browser`. A StartOS service
has no Docker, so `docker` in the `nod` image is `docker-shim/client.mjs`:

- **Browser calls** run upstream's bridge in `nod-sub`; it talks to the worker over
  `/data/control.sock`.
- **Workspace calls** go to the exec agent in `workspace-sub` over `/run/nod-exec/agent.sock`. The
  agent accepts only the call forms, users and folders Nod uses. It drops to the requested user with
  no capabilities, no extra groups and no-new-privileges. The socket's folder is open to group 1500
  only, which is Nod's.

Users: the main agent runs as 1000, connected apps as 20000-59999 (group 1002), and bots as
2000-19999 (group 1003). Nod numbers bots from 100000, which a StartOS container does not have, so
the agent subtracts 98000; bot 18001 and later are refused.

## Volume and Data Layout

Nod's own data, its workspaces and the browser profile share the `main` volume; the database and
the package's secrets have a volume each.

| Volume     | Mounted at                                                                       | Holds                                               |
| ---------- | -------------------------------------------------------------------------------- | --------------------------------------------------- |
| `main`     | `app-data` → `/nod-data` (nod); `app-data/workspaces` → `/workspace` (workspace) | Nod's data root (`NOD_DATA_ROOT`) and workspaces    |
| `main`     | `browser-data` → `/data` (nod, browser)                                          | browser profile and the `/data/control.sock` socket |
| `main`     | `workspace-tools` → `/home/node` (workspace)                                     | programs and packages Nod installs for itself       |
| `main`     | `exec` → `/run/nod-exec` (nod, workspace)                                        | the exec agent's socket                             |
| `postgres` | `/var/lib/postgresql/data`                                                       | the PostgreSQL cluster                              |
| `startos`  | not mounted in any subcontainer                                                  | `secrets.json`, `store.json`                        |

`/data/control.sock` is a hardcoded upstream path: `nod` and `browser` must both mount
`browser-data` at `/data`.

## File Models

Both files live in the `startos` volume, are JSON, and are only ever `merge`d, so a hand
edit survives.

- **`secrets.json`**: `dbPassword` (64 hex characters) and `vaultKey` (32 random bytes,
  base64, the format upstream's `parseCredentialKey` requires) are generated in init when
  missing. `authToken` (43-character base64url) is created only by the **Connect to Nod**
  action and replaced by **Reset Auth Token**. Changing any of them restarts Nod. Do not
  change `vaultKey` on an existing install: it seals the model and app connections stored in
  the database, and those become unreadable.
- **`store.json`**: `primaryUrl`, written by **Set Primary URL**; `localAi` (`none`,
  `ollama`, `llama-cpp` or `strata`), written by **Connect Local Services**.

StartOS sets these environment variables on the `nod` daemon: `PORT=4310`,
`NOD_HOST=0.0.0.0`, `NOD_DATA_ROOT=/nod-data`, `DATABASE_URL`, `NOD_POSTGRES_PASSWORD`,
`NOD_AUTH_TOKEN`, `NOD_VAULT_KEY`, `NOD_PUBLIC_URL` (the primary URL),
`WORKSPACE_CONTAINER=nod-workspace`, `BROWSER_CONTAINER=nod-browser`,
`NODE_ENV=production`, `NOD_ANALYTICS_ENABLED=false`. While an engine is chosen in
**Connect Local Services** and reachable, it also sets `LLM_PROVIDER=compatible`,
`OPENAI_COMPATIBLE_BASE_URL=http://startos.internal:<port>/v1` and, for llama.cpp and Strata,
`OPENAI_COMPATIBLE_API_KEY`, read from the engine's `public/credentials.json` (mounted
read-only at `startos/dependencies/<id>` in the package's own container, and excluded from
backups). Nod treats these as a managed connection: it appears in Settings > Models, is
re-checked on every start, and is removed when the variables go away. Other model
connections are made in Nod's own settings.

## Dependencies

Ollama, llama.cpp and Strata are optional dependencies. Only the one chosen in **Connect
Local Services** is enabled, with kind `running`, so StartOS asks for it to be installed and
running. None is needed otherwise.

## Network Access and Interfaces

One interface, **Web Interface** (`ui`), served by the StartOS HTTP proxy from Nod's port 4310.

Nod accepts requests only for the host of `NOD_PUBLIC_URL`, which is the address chosen
with **Set Primary URL** (or, until one is chosen, StartOS's preferred address for the
interface). A request for any other address of the interface, such as the LAN IP, another
`.local` name or an onion address, gets `403 {"error":"This host is not permitted."}`. Upstream
also requires `NOD_PUBLIC_URL` to be HTTPS, so the primary URL is always an HTTPS address.

Apps connected through n8n's connection service (Gmail, Google Calendar and the other
Composio apps) send the user back to `<primary URL>/api/apps/callback`. Upstream accepts
that callback only on an HTTPS address whose host is a name, not an IP
(`src/shared/managed-callback.ts`). With an IP primary URL, such as a StartTunnel or LAN IP,
every such app fails at once with `422 Managed app sign-in cannot use this server address.`, and
Nod logs the same message as it starts. Choose a `.local` or domain address as the primary URL to
connect them.

### Outbound firewall

Upstream keeps the workspace off private networks, and this package does the same:

- **Workspace**: has its own network namespace, joined to the service by the `nodws0` link
  (198.18.77.0/30) and masqueraded. It reaches the internet and the server's DNS resolver; private
  IPv4 ranges and all IPv6 are blocked (`docker-shim/workspace.nft`).
- **Browser** (uid 1000, any group but 1500): shares the service's network. Private ranges, IPv6,
  Nod's port and PostgreSQL are blocked (`docker-shim/service.nft`).
- **The Nod server** itself is not restricted, so it can reach local AI engines and n8n.

Nod's tools therefore cannot open your router, other services or anything else on the LAN.

## Installation and First-Run Flow

Install creates the empty `nod` database, so a backup works even before the first start. It also
raises a critical **Connect to Nod** task, and Nod does not start until it is run.
The action creates the authentication token and shows a sign-in link,
`<primary URL>/#access=<token>`. Opening it posts the token to `/api/access`, which sets an
HttpOnly cookie that holds the token; the token can also be pasted on Nod's sign-in page.
An important **Set Primary URL** task is raised too, and stays until a URL is chosen.

## Actions

Nod's own settings cover everything else; these five actions handle sign-in, its address and
services on this server.

- **Connect to Nod** (`connect`): shows the sign-in link (with a QR code) and the token.
  Creates the token only if none exists, so running it again to sign in another device signs
  nothing out. Safe to repeat.
- **Reset Auth Token** (`reset-auth-token`): replaces the token and shows the new link.
  Because the sign-in cookie holds the token, every signed-in browser is signed out, and Nod
  restarts.
- **Set Primary URL** (`set-primary-url`): picks the address Nod accepts and puts in its
  links. Nod restarts, and the other addresses then answer 403.
- **Connect Local Services** (`connect-local-services`): chooses Ollama, llama.cpp, Strata or none as
  Nod's managed model server; Nod restarts to apply it. Safe to repeat.
- **Connect n8n** (`connect-n8n`): shows n8n's bridge address (`http://startos.internal:<port>`)
  for Nod's built-in n8n app (Apps > n8n, with a token from n8n's instance-level MCP
  settings), or says n8n is not installed. Changes nothing; safe to repeat. Nod accepting this
  address is read from upstream source (its n8n path falls back to a local transport that
  allows plain HTTP to private addresses); a full connect has not been tested.

## Tasks

Two tasks guide the first run.

- **Connect to Nod**, critical: raised while `secrets.json` has no `authToken` (on
  install). Cleared by running the action.
- **Set Primary URL**, important: raised while no primary URL is stored or the stored one is
  no longer one of the interface's addresses. Cleared by running the action.

## Health Checks

Nod starts only once the first three pass, in the order the daemons depend on each other.

- **Database**: `pg_isready -U nod`.
- **Browser**: `/data/control.sock` exists. A failure means the browser worker did not start.
- **Workspace**: a command runs through the stand-in `docker`, the way Nod runs its own. A failure
  means the agent or its network did not start; Nod does not start without them.
- **Web Interface**: port 4310 is listening.

## Backups and Restore

The `nod` database is dumped with `pg_dump` and rebuilt on restore (initdb, `pg_restore`,
then the `nod` user's password is reset from the restored `secrets.json`). The `postgres`
volume's files are never copied. The `main` (except its sockets) and `startos` volumes are copied, so the
auth token, the vault key and all workspaces come back with the restore.

## Limitations and Differences

What differs from running Nod with upstream's Docker setup:

1. Nod's workspace and browser cannot reach the local network or other services (see Outbound
   firewall), and have no IPv6.
2. Only the primary URL works; every other address of the interface answers 403, and apps
   that use n8n's connection service need a primary URL that is a name, not an IP.
3. Only one AI engine on this server can be the managed model server at a time.
4. x86_64 only: the workspace image installs a prebuilt x86_64 `rtk` binary.
5. Analytics are disabled (`NOD_ANALYTICS_ENABLED=false`).
6. The workspace and browser have no memory, CPU or process limits of their own; upstream's
   Docker setup caps each. A runaway command can use the whole server's memory.
7. Settings → Privacy & data's expiry of saved tool outputs (off by default) clears the main
   agent's outputs but not the bots'. Nod's clean-up looks for bot folders owned by uid 100000
   and up, and bots here run as 2000-19999.

---

## Quick Reference for AI Consumers

```yaml
package_id: 'nod'
image: 'built from upstream-project (nod, browser, workspace) + stock postgres'
architectures: ['x86_64']
subcontainers:
  ['nod-sub', 'data-sub', 'browser-sub', 'workspace-sub', 'postgres-sub']
volumes:
  main: 'app-data -> /nod-data, app-data/workspaces -> /workspace, browser-data -> /data, workspace-tools -> /home/node, exec -> /run/nod-exec'
  postgres: '/var/lib/postgresql/data'
  startos: 'secrets.json, store.json'
file_models: ['startos/secrets.json', 'startos/store.json']
startos_managed_env_vars:
  - PORT
  - NOD_HOST
  - NOD_DATA_ROOT
  - DATABASE_URL
  - NOD_POSTGRES_PASSWORD
  - NOD_AUTH_TOKEN
  - NOD_VAULT_KEY
  - NOD_PUBLIC_URL
  - WORKSPACE_CONTAINER
  - BROWSER_CONTAINER
  - NODE_ENV
  - NOD_ANALYTICS_ENABLED
  - LLM_PROVIDER
  - OPENAI_COMPATIBLE_BASE_URL
  - OPENAI_COMPATIBLE_API_KEY
dependencies: ['ollama (optional)', 'llama-cpp (optional)', 'strata (optional)']
interfaces:
  ui: { port: 4310, protocol: 'http, via the StartOS proxy' }
actions:
  [
    'connect',
    'reset-auth-token',
    'set-primary-url',
    'connect-local-services',
    'connect-n8n',
  ]
tasks: ['connect (critical, no auth token)', 'set-primary-url (important)']
health_checks: ['Database', 'Browser', 'Workspace', 'Web Interface']
```
