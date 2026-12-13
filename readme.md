# Event Ticket Booking System (TicketFlow)

A full-stack MERN (MongoDB, Express, React, Node.js) application built using Test-Driven Development (TDD) for browsing, searching, booking, and managing events with role-based access control (User and Admin).

## Features

- **Authentication & RBAC:** JWT-based user registration and login supporting `user` and `admin` roles.
- **Event Management (Admin):** Create, update, delete events, and dynamically add seats while enforcing unique event codes.
- **Event Discovery & Search:** View upcoming events and filter by name, venue, category, date range, and price range.
- **Atomic Ticket Booking:** Book tickets with real-time seat validation, concurrency-safe atomic decrements, and past-event guards.
- **Booking Management:** View personal booking history and cancel upcoming confirmed bookings to automatically restore seat availability.

## Tech Stack

- **Backend:** Node.js, Express, MongoDB, Mongoose, JWT (`jsonwebtoken`), `bcryptjs`
- **Frontend:** React (Vite), Tailwind CSS, Axios, React Router
- **Testing:** Jest, Supertest

## Local Setup Instructions

### Prerequisites

- Node.js (v18+)
- MongoDB running locally on `mongodb://127.0.0.1:27017` (or a MongoDB Atlas URI)

### 1. Clone the Repository

```bash
git clone <your-repo-url>
cd event-ticket-booking-system
```
