# Wanderly Frontend (React + Vite)

## Run

Install dependencies and start the development server:

```bash
npm install
npm run dev
```

Vite runs at `http://localhost:5173` to match the backend CORS origin.

## Backend Connection

The frontend is configured to use the Spring Boot API at `http://localhost:8080/api`.

Sign in with a username or registered email. Social sign-in and profile editing are unavailable until backend support is implemented.

See `../backend/README.md` for Java 21, MySQL, and backend setup.

## Images and API Keys

Keep the AI API key on the backend only.

Put photos in `public/images` and set `img: "/images/x.jpg"` in `src/services/data.js`.