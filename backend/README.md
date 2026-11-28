# AI Travel Planning & Booking - Backend (Spring Boot)
Java 25, Spring Boot 3.5, Spring Security + JWT, JPA, MySQL 8, REST API.

## Run
1. Install JDK 25, Maven and MySQL 8.
2. Create the database and sample data: `mysql -u root -p < database/init.sql`
3. Set environment variables (PowerShell): `$env:DB_USER="root"; $env:DB_PASSWORD="your-password"`
   Optional: `JWT_SECRET` (32+ characters), `ADMIN_PASSWORD`, and AI planner settings below.
4. Start: `mvn spring-boot:run` (API at http://localhost:8080). Tests: `mvn test`.

## Accounts
## Accounts

The admin account (`admin`) is created on first start. Set a secure password using the `ADMIN_PASSWORD` environment variable before running the application. Never use default credentials in production. Registration always creates a normal USER. Login accepts either the username or the registered email address.

## AI planner
`POST /api/ai/plan` accepts `destination`, `days`, `budget` (yuan), optional `interests` (up to 10 strings), and optional `request`. Provider, key, base URL, and model are read by the backend from `AI_PROVIDER`, `AI_API_KEY`, `AI_BASE_URL`, and `AI_MODEL`. `ANTHROPIC_API_KEY` and `DEEPSEEK_API_KEY` are provider-specific alternatives when `AI_API_KEY` is not set; only the key for the selected provider is used. Defaults are Anthropic, `https://api.anthropic.com`, and `claude-sonnet-5`; selecting DeepSeek defaults to its Anthropic-compatible `https://api.deepseek.com/anthropic` endpoint and `deepseek-chat`.

The response contains the source (`DEEPSEEK`, `ANTHROPIC`, or `FALLBACK`), request constraints, a database-backed total, and catalog package items with itinerary day numbers. Provider names are returned only when a model request succeeded and produced valid catalog items. Every result is checked against the MySQL catalog, requested destination and trip length, duplicate IDs are removed, and database prices are summed against the budget. With no matching catalog items, no provider key, or a request/response failure, the rule-based catalog planner is used and labeled `FALLBACK`.

To select DeepSeek in the backend PowerShell terminal, set the key and provider before starting Spring Boot:

```powershell
$env:AI_PROVIDER = "deepseek"
$env:DEEPSEEK_API_KEY = "<your DeepSeek API key>"
# Optional overrides:
$env:AI_BASE_URL = "https://api.deepseek.com/anthropic"
$env:AI_MODEL = "deepseek-chat"
..\mvnw.cmd spring-boot:run
```

For Anthropic, set `$env:AI_PROVIDER = "anthropic"` and `$env:ANTHROPIC_API_KEY = "<your Anthropic API key>"`. The key stays in the backend environment. If the selected provider has no key or its request fails, the rule-based catalog fallback is returned.

## Endpoints
| Method | Path | Access |
|---|---|---|
| POST | /api/auth/register, /api/auth/login | public |
| GET | /api/packages?q=&type=, /api/packages/{id} | public |
| POST | /api/ai/plan | public |
| POST, GET | /api/orders | logged in |
| POST | /api/orders/{id}/cancel | owner |
| POST, PUT, DELETE | /api/admin/packages(/{id}) | admin |
| GET | /api/admin/stats, /orders, /users | admin |
| PUT | /api/admin/orders/{id}/status | admin |

Booking creation requires a logged-in user, contact name and phone, package IDs, future-or-today `YYYY-MM-DD` travel dates, and quantities from 1 to 10. The backend loads package titles and prices from the database, persists the booking and its items transactionally, and returns the saved booking ID. `GET /api/orders` returns that user's saved booking history. Since checkout does not process a real payment, new bookings are marked `Confirmed`, not `Paid`.

## Connect the frontend
In the frontend set `MOCK=false` in `src/services/api.js`. CORS allows http://localhost:5173 (change `app.cors.origin` if needed).

## Security notes
BCrypt password hashing, stateless JWT, admin routes restricted by role, prices recalculated on the server, validated request bodies, secrets from environment variables.
