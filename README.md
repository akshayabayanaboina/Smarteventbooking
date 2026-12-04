# Smart Event Booking System

## 1. Project Description

Smart Event Booking System is a web application used to book tickets for events like concerts, workshops and seminars.

Users can create accounts, view events, select seats and confirm their bookings.

The main purpose of this project is to prevent double booking and manage seats correctly.

## 2. Main Features

- User registration and login.
- Create and manage events.
- View all available events.
- Check available seats.
- Hold tickets for 2 minutes.
- Confirm ticket bookings.
- Cancel bookings.
- View personal booking history.
- Automatically release expired holds.

## 3. Technologies Used

- **Frontend:** React, HTML, CSS, JavaScript.
- **Frontend Development Tool:** Lovable AI.
- **Backend:** Supabase.
- **Database:** PostgreSQL.
- **Authentication:** Supabase Auth.
- **Version Control:** Git and GitHub.

## 4. Database Information

The project uses PostgreSQL to store information.

Main database tables:

1. Profiles – Stores user details.
2. Events – Stores event information.
3. Holds – Stores temporarily reserved seats.
4. Bookings – Stores confirmed bookings.
5. Idempotency Keys – Prevents duplicate bookings.

## 5. How Booking Works

1. User logs into the application.
2. User selects an event.
3. User chooses the number of seats.
4. System holds the seats for 2 minutes.
5. User confirms the booking.
6. Booking details are saved in the database.

## 6. Seat Availability

The system calculates available seats using this formula:

**Available Seats = Total Seats - Booked Seats - Held Seats**

Example:

- Total Seats: 100
- Booked Seats: 60
- Held Seats: 10
- Available Seats: 30

  
Complete folder structure

smart-event-booking/
│
├── frontend/
│   └── src/
│       ├── components/
│       │   ├── Navbar.jsx
│       │   └── EventCard.jsx
│       │
│       ├── pages/
│       │   ├── Home.jsx
│       │   ├── Login.jsx
│       │   ├── Register.jsx
│       │   ├── Events.jsx
│       │   ├── Booking.jsx
│       │   └── MyBookings.jsx
│       │
│       ├── App.jsx
│       └── main.jsx
│
├── backend/
│   ├── app.py
│   ├── database.py
│   ├── models/
│   │   ├── user.py
│   │   ├── event.py
│   │   ├── hold.py
│   │   └── booking.py
│   │
│   ├── routes/
│   │   ├── auth.py
│   │   ├── events.py
│   │   └── bookings.py
│   │
│   └── requirements.txt
│
├── database/
│   └── schema.sql
│
├── README.md
├── PROMPTS.md
└── .gitignore


## 7. Important Features

- Prevent booking more seats than available.
- Automatically release expired holds.
- Prevent duplicate bookings.
- Allow users to manage only their own bookings.
- Maintain correct seat availability during simultaneous bookings.

## 8. How to Run the Project

Step 1: Download or clone the project.

Step 2: Open the project in VS Code.

Step 3: Install dependencies.

```bash
npm install
```

Step 4: Configure the database connection.

Step 5: Start the application.

```bash
npm run dev
```

## 9. Future Enhancements

- Online payment.
- QR code ticket generation.
- Email booking confirmation.
- Event notifications.

## 10. Project Details

- Project Name: Smart Event Booking System
- Project Type: Full-Stack Web Application
- Development Tool: Lovable AI
- Backend: Supabase
- Database: PostgreSQL
- Repository: GitHub

## Conclusion

The Smart Event Booking System makes event ticket booking easy, fast and secure. It helps users book tickets and helps organisers manage events and seat availability efficiently.
