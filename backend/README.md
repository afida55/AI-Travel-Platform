# AI Travel Planning & Booking - Backend (Spring Boot)

Java 21, Spring Boot 3.5, Spring Security + JWT, JPA, MySQL 8, REST API.

## Run

1. Install JDK 21, Maven, and MySQL 8.

2. Create the database and sample data:

   ```bash
   mysql -u root -p < database/init.sql
   ```

3. Set environment variables in PowerShell:

   ```powershell
   $env:DB_USER = "root"
   $env:DB_PASSWORD = "your-password"
   ```

   Optional variables include `JWT_SECRET` (32+ characters), `ADMIN_PASSWORD`, and the AI planner settings described below.

4. Start the backend:

   ```bash
   mvn spring-boot:run
   ```

   API: http://localhost:8080

   Run tests:

   ```bash
   mvn test
   ```

## Accounts

The admin account (`admin`) is created on first start. Configure a secure password using the `ADMIN_PASSWORD` environment variable before running the application. Never use default credentials in production.

Registration always creates a normal USER. Login accepts either the username or the registered email address.

## AI Planner

`POST /api/ai/plan` accepts `destination`, `days`, `budget` (yuan), optional `interests` (up to 10 strings), and optional `request`.

The provider, API key, base URL, and model are read by the backend from `AI_PROVIDER`, `AI_API_KEY`, `AI_BASE_URL`, and `AI_MODEL`.

`ANTHROPIC_API_KEY` and `DEEPSEEK_API_KEY` are provider-specific alternatives when `AI_API_KEY` is not set. Only the key for the selected provider is used.

Defaults are Anthropic, `https://api.anthropic.com`, and `claude-sonnet-5`. Selecting DeepSeek defaults to its Anthropic-compatible `https://api.deepseek.com/anthropic` endpoint and `deepseek-chat`.

The response contains the source (`DEEPSEEK`, `ANTHROPIC`, or `FALLBACK`), request constraints, a database-backed total, and catalog package items with itinerary day numbers.

Provider names are returned only when a model request succeeded and produced valid catalog items. Every result is checked against the MySQL catalog, requested destination and trip length. Duplicate IDs are removed, and database prices are summed against the budget.

With no matching catalog items, no provider key, or a request/response failure, the rule-based catalog planner is used and labeled `FALLBACK`.

### Configure DeepSeek

To select DeepSeek in the backend PowerShell terminal, set the provider and API key before starting Spring Boot:

```powershell
$env:AI_PROVIDER = "deepseek"
$env:DEEPSEEK_API_KEY = "<your DeepSeek API key>"

# Optional overrides:
$env:AI_BASE_URL = "https://api.deepseek.com/anthropic"
$env:AI_MODEL = "deepseek-chat"

mvn spring-boot:run
```

### Configure Anthropic

For Anthropic, set:

```powershell
$env:AI_PROVIDER = "anthropic"
$env:ANTHROPIC_API_KEY = "<your Anthropic API key>"
```

The API key stays in the backend environment. If the selected provider has no key or its request fails, the rule-based catalog fallback is returned.

## Endpoints

| Method | Path | Access |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | Public |
| GET | `/api/packages?q=&type=`, `/api/packages/{id}` | Public |
| POST | `/api/ai/plan` | Public |
| POST, GET | `/api/orders` | Logged in |
| POST | `/api/orders/{id}/cancel` | Owner |
| POST, PUT, DELETE | `/api/admin/packages(/{id})` | Admin |
| GET | `/api/admin/stats`, `/orders`, `/users` | Admin |
| PUT | `/api/admin/orders/{id}/status` | Admin |

## Booking Management

Booking creation requires a logged-in user, contact name and phone, package IDs, future-or-today `YYYY-MM-DD` travel dates, and quantities from 1 to 10.

The backend loads package titles and prices from the database, persists the booking and its items transactionally, and returns the saved booking ID.

`GET /api/orders` returns that user's saved booking history.

Since checkout does not process a real payment, new bookings are marked `Confirmed`, not `Paid`.

## Connect the Frontend

In the frontend, set `MOCK=false` in `src/services/api.js`.

CORS allows `http://localhost:5173`. Change `app.cors.origin` if needed.

## Security Notes

- Passwords are hashed using BCrypt.
- Authentication uses stateless JWT.
- Admin routes are restricted by role.
- Package prices are recalculated on the server.
- Request bodies are validated.
- Sensitive configuration and API keys are read from environment variables.
- Never commit private API keys, database passwords, JWT secrets, or Firebase service-account credentials.