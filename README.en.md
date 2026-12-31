[日本語](README.md)

# Shocotte

**Shocotte** (pronounced *shokotto*) is a general-purpose CMS package for developers, built with Laravel and Next.js.
It is installed in the target environment and customized to fit the requirements.

This README is for people who install and develop Shocotte. The document uses the following terms.

- **Implementing developer:** A person who installs Shocotte and configures or customizes the environment
- **Site operator:** A person who manages articles, pages, members, and similar content in the admin
- **Visitor:** A person who browses the public site
- **AI client:** An external tool that connects to Shocotte through MCP

Operating procedures and the notes for installation, configuration, and customization are in the official manual. It contains the operator manual for site operators and the developer guide for implementing developers.

[https://manual.shocotte.jp/](https://manual.shocotte.jp/)

Shocotte consists of the following parts.

- **Core:** Laravel. Handles authentication, authorization, business rules, database access, and the API
- **Web:** Next.js / React. Provides the public site, the admin, and the MCP endpoints
- **Module:** Adds detailed permission management (`rbac`) and a small-scale store (`ec`) on top of the CMS basics
- **Theme:** Replaces the appearance of the public site

Public multilingual support is part of the CMS basics, not a module.

## Free evaluation of Core and additional themes, and commercial licensing

Free use applies only to releases of [Core](https://github.com/shocotte-owner/shocotte) and the [four additional themes](https://github.com/shocotte-owner/shocotte-themes) published with the [Evaluation License](EVALUATION-LICENSE.en.md) in their respective official repositories. You can inspect, modify and test those releases in a private environment and publish your own noncommercial personal website for free. No Shocotte account or order is required. This does not restrict viewing or forking under the [GitHub Terms of Service](https://docs.github.com/en/site-policy/github-terms/github-terms-of-service#d-user-generated-content).

You can evaluate the code with local AI. External AI is permitted only if you can prevent the code from being used for training or reused externally and control access to it. You need prior permission to share code with contractors for evaluation.

Purchase a [commercial license](LICENSE.en.md) before undertaking client work, paid or unpaid, delivering to a client, using Core in business or running it in production for internal operations or a nonprofit organization. You may keep the changes made during evaluation once your commercial license covers that release. The purchasing individual or organization may reuse the product across projects and sites under the terms presented at purchase. You may not resell or redistribute the product as a general-purpose CMS.

Your commercial license takes effect when card payment is completed or when we confirm receipt of a bank transfer. From that point, we do not accept returns, refunds or cancellations of the Core commercial license due to a change of mind. Read the [commercial disclosure](https://shocotte.jp/en/tokushoho) before purchasing.

The Core commercial license includes commercial use of the additional themes. RBAC and EC are sold separately and are outside the scope of free evaluation. GitHub invitations are required only for the private repositories of the modules you purchase. EC requires commercial licenses for both Core and RBAC. See the [Core evaluation guide](https://manual.shocotte.jp/en/evaluation/) and [Products and prices](https://shocotte.jp/en/shop).

## System layout

```text
Browser
  |
  v
Next.js (web)
  |- Public site: web/src/app/(site)
  |- Admin:       web/src/app/(admin)
  |
  |- /api/* -----+
  |- /sanctum/*  |--> Laravel (core) --> MySQL
  `- /storage/* -+          |
                            `--> storage
```

Visitor and site-operator browsers connect to Web (Next.js). Web forwards requests for `/api`, `/sanctum`, and
`/storage` to Core (Laravel). This layout serves the public site and the admin on the
same origin (the same URL scheme, host, and port) and
shares Sanctum cookie authentication.

The main directories are as follows.

```text
core/
  app/Domain/                  Business logic for the CMS basics
  app/Modules/                 Module install location
  database/seeders/            Initial data and demo data

web/
  src/app/(site)/              Public site
  src/app/(admin)/             Admin
  src/modules/                 Module screens and integration on the Web side
  src/themes/                  Public-site themes
  scripts/theme-import/        Theme import from HTML

make/                          Development and inspection commands
docker-compose.dev.yml         Docker Compose for development and inspection
```

## CMS basics

- Articles, pages, categories, and tags
- TOP page editing
- Media management
- Forms
- Members, member login, and terms consent
- Site settings, SEO, and navigation
- Activity history and the dashboard
- Public multilingual support
- Theme selection and theme import from HTML
- Site initialization

## Permissions and modules

The CMS basics include the following initial roles.


| Role | Scope | Admin |
| --- | --- | --- |
| Administrator (`admin`) | Every operation | Available |
| Editor (`editor`) | Operations around articles | Available |
| Customer (`customer`) | Member features on the public site | Unavailable |


Detailed role and permission management is added by the `rbac` module. A small-scale store is added by the `ec` module.
`ec` requires `rbac` to be installed and enabled first.

The site operator installs modules from **Module management** in the admin.

1. Upload the purchased module zip
2. Install the module
3. Enable the module

A normal `migrate --seed` does not install or enable `rbac` or `ec`.
Enabling `ec` makes the public `/shop` and the admin `/{admin path}/ec` available.
Screens and APIs of a disabled module return 404.

## Requirements

- Docker Engine
- Docker Compose v2
- Make

The development steps from this chapter onward assume Docker. You do not need to install PHP, Composer, Node.js, or npm
directly on the development host. Composer, npm, and Artisan
run inside Docker containers.

For production without Docker, use PHP 8.5.x (8.5.14 or later) and Node.js 26.x (tested with 26.15.1).

## First-time development setup

`docker-compose.dev.yml` is for development and inspection only. It is not a production deployment layout.

Compose creates the database volume and the uploaded-media volume for each project. `docker volume create` is unnecessary. The default project name is the directory name of this repository. The volume names are `{project}_mysql-data` and `{project}_media-data`.

### 1. Run another project on the same PC at the same time

Copy `make/config.local.mk.example` to `make/config.local.mk` and set the project name and host ports. That file is gitignored.

```make
COMPOSE_PROJECT_NAME=customer-a
WEB_PORT=3010
CORE_PORT=8010
DB_PORT=3317
MAILPIT_SMTP_PORT=1026
MAILPIT_UI_PORT=8026
```

When `NEXT_PUBLIC_SITE_URL` and `SHOCOTTE_FRONT_URL` are omitted, they are `http://127.0.0.1:{WEB_PORT}`. `make down` stops only that project's containers. `make reset-local CONFIRM=1` resets only that project's database and media.

### 2. Prepare environment files, dependencies, and OAuth keys

```bash
make setup
```

`make setup` creates environment files, dependencies, OAuth keys, and `APP_KEY` only when they are missing. It then applies pending migrations and runs `DatabaseSeeder`.

- Creates the root `.env` from `.env.example`
- Creates `core/.env`, `core/.env.testing`, and `core/.env.e2e` from each example
- Creates `web/.env.local` from `web/.env.example`
- Starts the database container and waits until it accepts connections
- Runs `composer install` in the Core container when `core/vendor` is missing
- Runs `npm install` in the Web container when `web/node_modules` is missing
- Regenerates the theme registry from the installed themes and validates them
- Creates the Laravel storage link when it is missing
- Creates Passport OAuth keys when they are missing
- Generates `APP_KEY` in `core/.env` when it is empty
- Runs `php artisan migrate --seed`

Later runs also execute `DatabaseSeeder`. The initial administrator email, display name, and password are updated from `SHOCOTTE_INIT_ADMIN_*` in `core/.env` at that time. Environment files, dependencies, OAuth keys, and `APP_KEY` are left in place.

### 3. Start the containers

```bash
make dev-d
```

Services that start:

- MySQL 8.4
- Laravel Core
- Next.js Web
- Mailpit

That completes the first-time setup. Later starts use `make dev` or `make dev-d`.

## Development URLs


| Purpose | URL |
| --- | --- |
| Public site | [http://127.0.0.1:3000](http://127.0.0.1:3000) |
| Admin login | [http://127.0.0.1:3000/admin/login](http://127.0.0.1:3000/admin/login) |
| Admin | [http://127.0.0.1:3000/admin/dashboard](http://127.0.0.1:3000/admin/dashboard) |
| Core API | [http://127.0.0.1:8000/api](http://127.0.0.1:8000/api) |
| Mailpit | [http://127.0.0.1:8025](http://127.0.0.1:8025) |


From a browser, open **`127.0.0.1:3000`**, not `localhost:3000`.
Mixing both host names in the same session makes the cookie belong to a different site and
can break the redirect after login. The URLs above use the default ports. When `make/config.local.mk` changes `WEB_PORT`, `CORE_PORT`, or `MAILPIT_UI_PORT`, use those ports.

`migrate --seed` creates the following development accounts.


| Role | Email | Password |
| --- | --- | --- |
| Administrator | `admin@example.com` | `password` |
| Editor | `editor@example.com` | `password` |
| Customer | `customer@example.com` | `password1` |


The administrator email, password, and display name can be changed with `SHOCOTTE_INIT_ADMIN_*` in `core/.env`
before initialization. Do not use the example credentials in production.

## Environment files

Environment files are split by the program that reads them.


| File | Reader | Main use |
| --- | --- | --- |
| Root `.env` | Docker Compose | Settings passed as the same values to Core and Web |
| `core/.env` | Core (Laravel) | Database, mail, authentication, the initial administrator, and similar settings |
| `web/.env.local` | Web (Next.js) | The public site URL and similar settings |
| `core/.env.testing` | PHPUnit | Automated tests only |
| `core/.env.e2e` | Core E2E environment | Playwright E2E only |


When you add or change a setting, place it according to which program reads it.
For example, put the database and mail in `core/.env`, and the public site URL in `web/.env.local`.
Pass a value from the root `.env` through Docker Compose only when both Core and Web need the same value.

### Admin path

The leading segment of the admin URL can be changed with `SHOCOTTE_ADMIN_PATH`.
Both Core and Web read it, so set it in the root `.env`.

```dotenv
SHOCOTTE_ADMIN_PATH=admin
```

Changing it to `admin123`, for example, makes the admin login URL `/admin123/login`.
After the change, start this project's Core and Web again.

```bash
make dev-d
```

- The previous admin path returns 404. It does not redirect to the new path
- The Laravel API paths under `/api/admin/*` do not change
- `SHOCOTTE_ADMIN_PATH` cannot be changed from the admin
- `robots.txt` disallows `/member` and `/shop/receipts`, and does not list the admin path

In E2E, `SHOCOTTE_ADMIN_PATH` is overridden only while the tests run, then restored to the value in the root `.env`.

### Product name shown in the admin

The product name shown as the login screen subtitle and at the top of the admin menu can be changed with `SHOCOTTE_ADMIN_BRAND_NAME` in `core/.env`. When it is not set, `Shocotte CMS` is shown.

```dotenv
SHOCOTTE_ADMIN_BRAND_NAME="Example CMS"
```

With this example, the login screen subtitle becomes “Example CMS admin panel”. It cannot be changed from the admin. If the configuration cache is used, run `php artisan config:clear` after changing it.

### Admin two-factor authentication

Two-factor authentication is OFF initially. A superuser selects ON/OFF and one site-wide method (authenticator app / email) under **Site settings → Site information**. Changes require settings management permission and reauthentication. Other administrators cannot change this policy.

- **Authenticator app (TOTP):** initial enrollment first verifies the registered email. Register the QR code or setup key, verify the app code, and save the recovery codes before sign-in completes
- **Email:** use the verification code delivered to the registered address. Initial setup and recovery also require acknowledgement of saved personal recovery codes
- Use **Security** to enroll again, confirm email delivery, or regenerate personal recovery codes. User management permission is not required
- If the app or email is unavailable, use a saved recovery code. If those codes are also unavailable, the superuser verifies the person's identity and resets authentication from the staff user editor. The one-time recovery code is displayed once and expires after 30 minutes. It is not included in the notification email; deliver it through the identity-verified contact method
- Password, email, sign-in suspension, deletion, and third-party reset changes invalidate the affected user's sessions, remember token, PATs, and MCP OAuth grants / tokens. Resetting two-factor authentication does not lift sign-in suspension

Configure Core's `MAIL_*` settings and sender, and verify real delivery to registered addresses. Initial TOTP enrollment also uses email. Synchronize server and device clocks, and verify HTTPS and Sanctum Cookie settings. Keep `APP_KEY` secure and backed up: encrypted authenticator secrets depend on it. Do not regenerate the key as a recovery measure.

Laravel runs `shocotte:admin-two-factor-prune` hourly to remove expired authentication requests. Enable the Laravel scheduler in production (`php artisan schedule:run` every minute through cron, or equivalent process management).

OAuth connections reach consent only after additional authentication completes. If the connection expires during authentication, restart the connection from the originating application.

#### When the superuser cannot complete additional authentication

The implementing developer changes `core/.env` on the server:

```dotenv
SHOCOTTE_SUPERUSER_TWO_FACTOR_DISABLED=true
```

1. Run Core's `php artisan config:cache` when production uses cached configuration, or `php artisan config:clear` in development. Apply the change to persistent application processes and workers. Keep every instance consistent
2. Sign in using the superuser's email and correct password. Other administrators still need two-factor authentication
3. Enroll the authenticator again under **Security**, or restore access to the registered mailbox. To change methods, complete verification of the new method under **Site settings → Site information**
4. Set the value back to `false` and apply configuration in the same way
5. Sign in again and verify that the selected authentication method works

This setting does not bypass passwords, sign-in suspension, or permissions. If the password is also lost, the implementing developer resets only the affected user's password. Do not initialize the site, run `make setup`, or rerun seeders for recovery.

See [Admin security](https://manual.shocotte.jp/en/admin/security/) for operating instructions.

## Everyday development commands

Run the following commands from the repository root.

```bash
make help                          # List available commands
make dev                           # Start in the foreground
make dev-d                         # Start in the background
make down                          # Stop the containers
make shell SERVICE=core            # Shell in the Core container
make shell SERVICE=web             # Shell in the Web container
make mysql                         # MySQL CLI
make reset-local CONFIRM=1         # Fully reset the development DB, themes, media, and related data
```

Media uploaded from the admin and the development database are stored in Docker volumes, so
`make down` does not remove them. `make reset-local CONFIRM=1` is a destructive command that resets media and the development database.

To load demo data for a theme, run the matching command.

```bash
make seed-demo-default
make seed-demo-journal
```

## Connecting a host SQL client

To connect to the development MySQL from an SQL client outside Docker, such as DBeaver, TablePlus, or HeidiSQL,
use the following values.


| Item | Value |
| --- | --- |
| Host | `127.0.0.1` |
| Port | `3307` |
| Database | `shocotte` |
| User | `shocotte` |
| Password | `secret` |


`db` in `DB_HOST=db` in `core/.env` is the service name used from inside Docker.
Do not use it from an SQL client outside Docker.

The standard development environment uses MySQL 8.4. Both `mysql` and `mariadb` connection definitions are available.
To use MariaDB in your deployment, set `DB_CONNECTION=mariadb` and the connection details in `core/.env`.

## Quality checks and tests

The implementing developer runs the following commands while the development containers are running.
Each command uses its own environment, so you do not change `APP_ENV` by hand.

```bash
make check       # Pint/PHPStan/PHPCS/PHPMD + Prettier/tsc/ESLint/Web unit
make test        # PHPUnit Unit/Feature + Next.js production build
make test-e2e    # Browser actions with Playwright
```


| Command | Core environment | DB |
| --- | --- | --- |
| `make dev-d` | local | Development MySQL |
| `make test` | testing | SQLite `:memory:` |
| `make test-e2e` | e2e | SQLite `storage/e2e/database.sqlite` |


`make test-e2e` resets a dedicated SQLite database and `storage/e2e/` on every run. It does not change the development MySQL or
the normal `storage/app/`. When it finishes, it returns Core and Web to the normal development settings.
When you run E2E, use `make test-e2e` rather than individual helper commands.

## Themes

A theme replaces the appearance of the public site without changing public URLs or the content data structure.
The product ships with `default` and `journal`, and the site operator selects one from the admin.

When creating a new theme, an AI client can get the part catalog, authoring conditions, and
inspection rules from the theme MCP. The artifacts an AI client produces are part HTML,
`theme.import.meta.json`, and the required media. The site operator imports the finished theme set
from the admin.

After import, Shocotte converts the theme to React, regenerates the theme list, registers the media, and
applies the result to Next.js. The site operator does not need to run conversion or build commands
on the server.

The implementing developer prepares a production environment that can run this process. Specifically, that means a Web source tree writable from Core,
Node.js, the bundled theme-import scripts, and a way to build and restart.
An environment that deploys only `.next` cannot apply an additional theme from the admin.

## MCP

MCP is the connection method that lets a supported AI client use Shocotte features over Streamable HTTP.
Shocotte provides two MCPs with separate purposes.

| MCP | Endpoint | What the AI client can do |
| --- | --- | --- |
| Theme MCP | `/mcp/theme` | List registered themes, check authoring readiness, get the conversion catalog and authoring conditions, and inspect theme-part HTML (4 tools, read-only) |
| Content MCP | `/mcp/content` | Get, list, create, and update articles and pages (8 tools, no delete) |

Web provides the MCP endpoints. If the public site is `https://example.com`, for example,
the content MCP endpoint is `https://example.com/mcp/content`.

### Connect from an AI client

MCP authentication uses OAuth 2.1 Authorization Code + PKCE. The OAuth authorization server is
included in Shocotte Core, so you do not create an OAuth app at Google, GitHub, or a similar provider.
You also do not hand the site operator a fixed Bearer token or PAT.

An “OAuth client” here means an AI client’s name, client ID, and
post-authentication redirect URL registered in Shocotte. The OAuth keys created by `make setup` are
the keys Shocotte uses to sign tokens. They are separate from the client ID entered in the AI client.

`McpOAuthClientSeeder`, called by `DatabaseSeeder`, registers the OAuth clients for the listed
AI clients (Cursor, Claude Code, Codex, and VS Code / Copilot) in Core. `php artisan migrate` alone
does not register them. For a new environment, run `migrate --seed`, or run
`php artisan db:seed --class='Database\Seeders\McpOAuthClientSeeder' --force` during initial provisioning.
The implementing developer does not create those OAuth clients separately.
Use the connection examples shown under **Site settings → MCP** in the admin, or give the site operator
these two items.

1. The MCP endpoint URL
2. The public client ID for the AI client in use (a client identifier that contains no secret)

| AI client | Product-default public client ID |
| --- | --- |
| Cursor | `01996ab8-8e2f-7e30-9c48-6f67f0b603c1` |
| Claude Code | `1cfd97c7-0dab-41b0-a8f3-7519a1e1257f` |
| Codex | `cad52ec0-8098-456a-a6dd-cba75a5a22fc` |
| VS Code / Copilot | `862d6048-0bee-4c92-a56e-bf177b07225b` |

In the product defaults, these are not secrets. They are identifiers shared by every Shocotte installation.
Access tokens, refresh tokens, user consent, and connection data are stored separately in each installation’s Core.

As of October 4, 2026, the four AI clients above were confirmed in the development environment through OAuth login,
the client name on the consent screen, tool discovery, disconnect and reconnect, and rejection after the server revokes the connection.
Other AI clients are outside the initial registration. Look up the OAuth redirect URL and settings format
in each product’s official documentation, add a public client to Core if needed, and
run the connection test on the installing side. There is currently no admin screen or standard command for that extra registration.

Server names are derived from the site host (for example, `example.com` → `example-com-theme`), so several sites can be registered in the same AI client without name collisions. The admin MCP settings screen shows examples with the site’s own server names.

The site operator registers those two items in the AI client, then follows the on-screen guidance to log in to Shocotte and
grant access. Do not reuse a client ID from another product.

In Cursor, you can register the servers in the project `.cursor/mcp.json` or the user-wide `~/.cursor/mcp.json`.

```json
{
  "mcpServers": {
    "example-com-theme": {
      "url": "https://example.com/mcp/theme",
      "auth": {
        "CLIENT_ID": "01996ab8-8e2f-7e30-9c48-6f67f0b603c1"
      }
    },
    "example-com-content": {
      "url": "https://example.com/mcp/content",
      "auth": {
        "CLIENT_ID": "01996ab8-8e2f-7e30-9c48-6f67f0b603c1"
      }
    }
  }
}
```

Register Claude Code and Codex from the CLI, then log in with OAuth (the same form as the connection examples in the admin).

```bash
claude mcp add --transport http --client-id 1cfd97c7-0dab-41b0-a8f3-7519a1e1257f --callback-port 8787 example-com-theme https://example.com/mcp/theme
claude mcp add --transport http --client-id 1cfd97c7-0dab-41b0-a8f3-7519a1e1257f --callback-port 8787 example-com-content https://example.com/mcp/content
claude mcp login example-com-theme
claude mcp login example-com-content

codex mcp add example-com-theme --url https://example.com/mcp/theme --oauth-client-id cad52ec0-8098-456a-a6dd-cba75a5a22fc
codex mcp add example-com-content --url https://example.com/mcp/content --oauth-client-id cad52ec0-8098-456a-a6dd-cba75a5a22fc
codex mcp login example-com-theme
codex mcp login example-com-content
```

Register VS Code / Copilot in the workspace `.vscode/mcp.json`.

```json
{
  "servers": {
    "example-com-theme": {
      "type": "http",
      "url": "https://example.com/mcp/theme",
      "oauth": {
        "clientId": "862d6048-0bee-4c92-a56e-bf177b07225b"
      }
    },
    "example-com-content": {
      "type": "http",
      "url": "https://example.com/mcp/content",
      "oauth": {
        "clientId": "862d6048-0bee-4c92-a56e-bf177b07225b"
      }
    }
  }
}
```

Replace `https://example.com` with the public site URL of the installed Shocotte.
For the detailed registration steps of each product, see the official documentation below.

- [Cursor MCP](https://cursor.com/docs/mcp)
- [Claude Code MCP](https://code.claude.com/docs/en/mcp)
- [Codex MCP](https://developers.openai.com/codex/mcp)
- [VS Code MCP](https://code.visualstudio.com/docs/copilot/reference/mcp-configuration)

For the technical specification of MCP authentication with OAuth, see the
[official MCP authorization specification](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization).

### Operations granted by OAuth

MCP OAuth treats the operations granted to the AI client as scopes.
They are not allowed through environment variables. The site operator confirms them on Shocotte’s login screen and consent screen
when connecting from the AI client.

| MCP | Scope | Granted operation |
| --- | --- | --- |
| Theme | `mcp:theme:read` | Read the information required to author a theme |
| Content | `mcp:content:read` | Read articles and pages |
| Content | `mcp:content:write` | Create and update articles and pages |
| Content | `mcp:content:publish` | Change published content and update content to the published state |

Content scopes cannot be granted to the theme MCP. At authorization time,
scopes that the connected MCP cannot use are removed from the request.

The connection flow is as follows.

1. The AI client requests authentication from Shocotte
2. If nobody is logged in, the site operator logs in with a Shocotte account
3. The consent screen shows the AI client name, the MCP being connected, and the requested operations
4. The site operator allows or denies the request
5. Only when the request is allowed, an access token with an expiry is issued to the AI client

Scopes alone do not decide the operation. On every request, Shocotte checks whether
the user is still allowed to use the system, whether the current role has the required permission, and whether the connection has been revoked.
A normal disconnect is done on the AI client side. To also invalidate the server-side connection, for example during incident response,
the implementing developer sends the target `token` and that AI client’s `client_id` to Core `POST /oauth/revoke`,
or revokes the target grant on Core. The access token and refresh token of the same grant are invalidated together.
There is currently no admin screen that lists or revokes grants.

### Use in the development environment

Starting with `make dev` or `make dev-d` enables both the theme MCP and the content MCP.
The default endpoints are as follows.

- Theme MCP: `http://127.0.0.1:3000/mcp/theme`
- Content MCP: `http://127.0.0.1:3000/mcp/content`

To change the local public site URL, pass the value at startup.

```bash
NEXT_PUBLIC_SITE_URL=http://example.test:3000 make dev-d
```

### Enable in production

The implementing developer sets, from the container platform into the Web container, the Core origin, the public site URL,
which MCPs to use, and the secrets for the OAuth entry. Do not write these MCP settings in `web/.env.local`.
Use a different, sufficiently long random value for each OAuth entry secret: one for the theme MCP and one for the content MCP.

```dotenv
CORE_ORIGIN=http://core:8000
NEXT_PUBLIC_SITE_URL=https://example.com

SHOCOTTE_THEME_MCP_ENABLED=1
SHOCOTTE_THEME_MCP_OAUTH_ENTRY_SECRET=<secret key for the theme MCP>
# When the source IP can be fixed
# SHOCOTTE_THEME_MCP_ALLOWED_IPS=203.0.113.10
# When connecting from a web app in the browser
# SHOCOTTE_THEME_MCP_ALLOWED_ORIGINS=https://ai-client.example.com

SHOCOTTE_CONTENT_MCP_ENABLED=1
SHOCOTTE_CONTENT_MCP_OAUTH_ENTRY_SECRET=<secret key for the content MCP>
# When the source IP can be fixed
# SHOCOTTE_CONTENT_MCP_ALLOWED_IPS=203.0.113.10
# When connecting from a web app in the browser
# SHOCOTTE_CONTENT_MCP_ALLOWED_ORIGINS=https://ai-client.example.com
```

When the AI client’s source IP can be fixed, `SHOCOTTE_*_MCP_ALLOWED_IPS` is recommended as a defense in addition to OAuth.
In an environment where the source IP changes, a client outside the allow list cannot connect to MCP, so decide according to operations.

Set `SHOCOTTE_*_MCP_ALLOWED_ORIGINS` when a web app in the browser connects directly to MCP.
Desktop AI clients usually do not send an `Origin` header, so that operation does not need `SHOCOTTE_*_MCP_ALLOWED_ORIGINS`.

MCP use requires OAuth authentication whether or not IP restrictions and Origin checks are in place.

### Publishing articles and pages

Being able to connect to the content MCP is separate from being able to publish articles and pages to visitors.
For an AI client to create or update an article or page in the published state, all three conditions below must be met.

1. The site operator has enabled **Allow publishing from external tools** under **Site settings → MCP** in the admin
2. The OAuth scope includes `mcp:content:publish`
3. The user logged in to Shocotte has permission to publish articles and pages

The admin permission is off in the initial state. While it is off, the AI client can create and update drafts.

## Production deployment notes

In production, the recommended layout is to build Core and Web as Docker images and deploy them to a container platform.
On AWS, images can be managed in ECR and deployed to ECS (including Fargate).

- Point visitors and site operators at Web, and forward `/api`, `/sanctum`, and `/storage` to Core
- Do not serve `/storage` directly from the reverse proxy. Pass it through Core’s public-access check
- Set `APP_KEY`, database credentials, the initial administrator, and OAuth keys for production
- Use HTTPS and set `SESSION_SECURE_COOKIE=true`
- Set mail API keys and SMTP credentials in Core environment variables, not in the admin
- Run the database migration and the required seeders in the deployment process
- Provide the Web source, Node.js, and a way to build and restart when themes are imported from the admin

In the standard layout, only Web is reachable from outside, and Web and Core are treated as the same origin.
A layout that also assigns Core a different URL and publishes it externally, including a subdomain split,
has not been verified in a real environment. If you adopt that layout,
set `SESSION_DOMAIN`, `SANCTUM_STATEFUL_DOMAINS`, `SHOCOTTE_FRONT_URL`, and CORS, and
verify cookies, CSRF, the reverse proxy, and the post-login redirect in a real browser.

When Web and Core use different registered domains (for example `example.com` and `example.net`),
Sanctum cookie authentication is not supported as a standard configuration. That case needs an additional implementation such as Bearer token authentication.

## Technology stack

- **Core:** Laravel 13, PHP 8.5.x (8.5.14 or later), Sanctum, Passport, MySQL 8.4
- **Web:** Next.js 16.5, React 19, TypeScript 6.0, Tailwind CSS v4, Node.js 26.15.1
- **E2E:** Playwright
- **Dates:** Laravel uses Carbon, Next.js uses date-fns
