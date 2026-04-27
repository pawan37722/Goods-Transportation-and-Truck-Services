# 🚛 TruckApp — Goods Transportation & Truck Services

A web-based platform for booking trucks and goods transportation services — similar to Ola/Uber but built specifically for logistics and cargo transport.

> **College Project** | Built with Node.js, Express, PostgreSQL (NeonDB), JWT Auth

---

## 📸 Screenshots

| Landing Page | Driver Dashboard | Customer Booking |
|---|---|---|
| Role selection | Availability toggle | Multi-step booking |

---

## 🧑‍💻 Features

### For Customers
- Register & login with JWT authentication
- Multi-step truck booking form (Goods → Vehicle → Driver → Payment)
- Live location detection to find nearby drivers
- Driver matching by vehicle type & distance radius
- Dynamic fare calculation (base fare + per km + surge pricing)
- Dummy QR payment page (₹100 fee, ₹90 refundable)
- Ride history with status tracking
- Rate drivers on a scale of 1–10

### For Drivers
- Multi-step registration (Personal → Truck Details → Images)
- Upload multiple truck images with primary image selection
- Go Online / Go Offline with live GPS location
- Accept or decline ride requests
- Start and complete rides
- View ride history and earnings estimate
- Rating system with penalty for late response or post-accept cancellation

### General
- JWT-based secure authentication
- Role-based access (driver vs customer)
- Ride status flow: Pending → Accepted → In Progress → Completed / Cancelled
- Rating system (1–10 scale) for both drivers and customers

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| Backend | Node.js (v24+), Express.js |
| Database | PostgreSQL via NeonDB (serverless) |
| Auth | JWT (JSON Web Token) + bcryptjs |
| File Uploads | Multer |
| Environment | dotenv |

---

## 📁 Folder Structure

```
truckapp/
│
├── backend/
│   ├── config/
│   │   ├── db.js              # PostgreSQL connection pool
│   │   └── schema.sql         # Full database schema
│   ├── middleware/
│   │   └── auth.js            # JWT auth + role guards
│   ├── routes/
│   │   ├── auth.js            # Register & Login endpoints
│   │   ├── driver.js          # All driver routes
│   │   └── customer.js        # All customer routes
│   ├── uploads/
│   │   └── trucks/            # Uploaded truck images (auto-created)
│   ├── .env.example           # Environment variable template
│   ├── package.json
│   └── server.js              # Main Express server
│
├── frontend/
│   ├── assets/
│   │   └── truck-placeholder.svg
│   ├── css/
│   │   └── style.css          # Main stylesheet
│   ├── js/
│   │   └── app.js             # Auth helpers, API wrapper, utilities
│   ├── pages/
│   │   ├── landing.html       # Home / role selection
│   │   ├── login.html         # Login form
│   │   ├── register.html      # Multi-step registration
│   │   ├── driver-dashboard.html
│   │   └── customer-dashboard.html
│   └── index.html             # Redirects to landing.html
│
├── docs/
│   ├── DEPLOYMENT.md
│   └── LOCAL_TESTING.md
│
├── .gitignore
└── README.md
```

---

## 🔌 API Endpoints

### Auth
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login |

### Driver (requires JWT + driver role)
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/driver/profile` | Save truck details |
| GET | `/api/driver/profile` | Get driver profile |
| POST | `/api/driver/availability` | Go online with location |
| DELETE | `/api/driver/availability` | Go offline |
| GET | `/api/driver/availability/status` | Check availability |
| GET | `/api/driver/pending-requests` | View pending ride requests |
| PATCH | `/api/driver/rides/:id/accept` | Accept a ride |
| PATCH | `/api/driver/rides/:id/cancel` | Cancel a ride |
| PATCH | `/api/driver/rides/:id/start` | Start a ride |
| PATCH | `/api/driver/rides/:id/complete` | Complete a ride |
| GET | `/api/driver/rides` | Ride history |

### Customer (requires JWT + customer role)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/customer/profile` | Get customer profile |
| PUT | `/api/customer/profile` | Update profile |
| POST | `/api/customer/search-drivers` | Find nearby available drivers |
| POST | `/api/customer/book` | Book a ride |
| GET | `/api/customer/rides` | Ride history |
| GET | `/api/customer/rides/:id` | Single ride details |
| POST | `/api/customer/rides/:id/rate` | Rate a ride |

---

## 🗺️ Driver Search Radius by Vehicle Type

| Vehicle Type | Radius |
|---|---|
| Mini Truck / Pickup | 5 km |
| Small Truck | 10 km |
| Large Truck | 15 km |
| Heavy Duty / Container | 20 km |
| Others | 25 km |

---

## 💰 Fare Calculation

```
Total Fare = (Base Fare ₹50 + Cost per KM × Distance) × Surge Multiplier
Platform Fee = ₹10 (deducted from booking fee)
```

---

## 👥 Contributors

- [Your Name] — Full Stack Developer
- College: [Your College Name]
- Subject: [Your Subject Name]

---

## 📄 License

This project is for educational purposes only.
