// Sample catalogue for development/testing only.
//
// The real application uses packages from:
// GET http://localhost:8080/api/packages
//
// Keep MOCK: false in the frontend configuration
// when you want to use the real MySQL + Spring Boot data.

export const PACKAGES = [
  {
    id: 1,
    title: "West Lake Scenic Day Tour",
    city: "Hangzhou",
    type: "Tour",
    days: 1,
    price: 280,
    rating: 4.8,
    tags: ["nature", "culture", "relax"],
    image:
      "https://images.unsplash.com/photo-1548919973-5cef591cdbc9?auto=format&fit=crop&w=1200&q=85",
    desc:
      "Explore the beautiful West Lake, enjoy a traditional tea experience, and take a relaxing boat ride.",
  },

  {
    id: 2,
    title: "Chengdu Food & Culture Trail",
    city: "Chengdu",
    type: "Tour",
    days: 1,
    price: 320,
    rating: 4.9,
    tags: ["food", "culture", "local"],
    image:
      "https://images.unsplash.com/photo-1552611052-33e04de081de?auto=format&fit=crop&w=1200&q=85",
    desc:
      "Discover Chengdu through hotpot, local street food, traditional culture, and a cooking experience.",
  },

  {
    id: 3,
    title: "Giant Panda Base Experience",
    city: "Chengdu",
    type: "Ticket",
    days: 1,
    price: 110,
    rating: 4.9,
    tags: ["nature", "animals", "family"],
    image:
      "https://images.unsplash.com/photo-1564349683136-77e08dba1ef7?auto=format&fit=crop&w=1200&q=85",
    desc:
      "Visit the Giant Panda Base and experience one of Chengdu's most popular attractions.",
  },
];