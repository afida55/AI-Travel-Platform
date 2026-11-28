# Wanderly – AI Travel Platform

Wanderly is an AI-powered travel planning platform designed to help users discover destinations, explore travel packages, plan personalized trips, and manage their travel experiences.

## Features

- **User Authentication:** Email/password authentication and Google sign-in.
- **AI Trip Planner:** Generate personalized travel itineraries based on destination, budget, interests, and trip duration.
- **Destination Discovery:** Explore travel destinations and attractions.
- **Travel Packages:** Browse and manage travel packages.
- **Booking Management:** Manage travel bookings and orders.
- **Wishlist:** Save and manage favorite travel options.
- **Interactive Maps:** Explore destinations and attractions through maps.
- **Admin Dashboard:** Manage platform content and operations.

## Technology Stack

### Frontend
- React
- Vite
- JavaScript
- CSS
- Firebase Authentication

### Backend
- Java 21
- Spring Boot
- Spring Security
- Spring Data JPA
- Maven
- JWT Authentication

### Integrations
- DeepSeek API for AI-powered travel planning
- Cloudinary for image management
- Brave Search API for place discovery
- Firebase for Google authentication

## Project Structure

```text
AI-Travel-Platform/
│
├── backend/
│   ├── src/
│   ├── database/
│   ├── pom.xml
│   └── README.md
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── README.md
│
├── .env.example
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

- Java 21
- Maven 3.9+
- Node.js and npm
- A configured database
- Required API credentials for enabled integrations

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd AI-Travel-Platform
```

### 2. Configure Environment Variables

Use `.env.example` as a reference for the required configuration.

Configure your backend environment variables and Firebase credentials locally.

**Important:** Never commit `.env` files containing real credentials, Firebase service-account files, or private API keys.

### 3. Run the Backend

```bash
cd backend
mvn spring-boot:run
```

### 4. Run the Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

## Documentation

- [Backend Documentation](backend/README.md)
- [Frontend Documentation](frontend/README.md)

## Security

Credentials and sensitive configuration should be stored in environment variables. Never expose private API keys, database passwords, JWT secrets, or Firebase service-account credentials in the repository.

## License

This project is currently maintained as a development project.
