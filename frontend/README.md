# Wanderly frontend (React + Vite)

Run `npm install` and then `npm run dev`. Vite is pinned to `http://localhost:5173` to match the backend CORS origin.

The frontend is configured to use the Spring Boot API at `http://localhost:8080/api`. Sign in with a username or registered email. Social sign-in and profile editing are unavailable until backend support is implemented.

See `../backend/README.md` for Java 25, MySQL, and backend setup. Keep the AI key on the backend only. Put photos in `public/images` and set `img: "/images/x.jpg"` in `src/services/data.js`.
