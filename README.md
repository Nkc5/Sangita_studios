# Sangeetha Studios Backend

Backend API for the Sangeetha Studios e-commerce platform built with Node.js, Express, Prisma, and PostgreSQL.

## Features

### Authentication & Authorization

* User Registration
* User Login
* JWT Authentication
* Admin Roles
* Vendor Roles
* Protected APIs

### Product Management

* Product CRUD
* Product Variants
* Categories
* Product Types
* Collections
* Popular Tags
* Product Ratings & Reviews

### Shopping Features

* Shopping Cart
* Wishlist
* Coupons & Discounts
* Rewards System

### Order Management

* Create Orders
* Order Tracking
* Payment Verification
* Order History

### Payment Integration

* Razorpay Integration
* Payment Processing
* Payment Verification

### Content Management

* Hero Sections
* Gallery Management
* YouTube Content
* FAQs
* Feature & Shipping Information
* Newsletters

### Customer Features

* Address Management
* Contact Us Forms
* Newsletter Subscription

### Integrations

* AWS S3 Image Uploads
* Twilio SMS Service
* Currency Conversion APIs
* Excel Product Import

---

## Tech Stack

### Backend

* Node.js
* Express.js

### Database

* PostgreSQL
* Prisma ORM

### Authentication

* JWT
* bcrypt

### Storage

* AWS S3

### Payments

* Razorpay

### Messaging

* Twilio

### Documentation

* Swagger UI
* Swagger Autogen

### Utilities

* Multer
* ExcelJS
* XLSX
* Node Cron

---

## Project Structure

```text
.
├── config/
├── controllers/
├── middleware/
├── prisma/
├── router/
├── utils/
├── datastore/
├── swagger.js
├── index.js
├── package.json
└── dockerfile
```

---

## Main Modules

### User Management

* User Registration
* User Login
* User Profile
* User Addresses

### Admin Management

* Admin Roles
* Admin Users
* Permissions

### Product Management

* Products
* Categories
* Collections
* Product Types
* Product Tags
* Bulk Product Upload

### E-commerce

* Cart
* Wishlist
* Orders
* Coupons
* Rewards

### Content Management

* Hero Banners
* Gallery
* YouTube Videos
* FAQs
* Features & Shipping

### Communication

* Newsletter
* Contact Us
* SMS Notifications

---

## Installation

### Clone Repository

```bash
git clone https://github.com/Nkc5/Sangita_studios.git
cd Sangita_studios
```

### Install Dependencies

```bash
npm install
```

### Create Environment File

Create a `.env` file:

```env
PORT=5000

DATABASE_URL=

JWT_SECRET=

AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_REGION=
AWS_BUCKET_NAME=

RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=

TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
TWILIO_PHONE_NUMBER=
```

---

## Database Setup

Generate Prisma Client:

```bash
npx prisma generate
```

Run Migrations:

```bash
npx prisma migrate deploy
```

For Development:

```bash
npx prisma migrate dev
```

---

## Running Application

### Development

```bash
npm run dev
```

Server:

```text
http://localhost:5000
```

---

## API Documentation

Swagger Documentation:

```text
http://localhost:5000/api-docs
```

---

## Image Uploads

The application supports:

* Single Image Upload
* Multiple Image Upload
* Product Image Management
* AWS S3 Storage

---

## Security Features

* JWT Authentication
* Password Hashing (bcrypt)
* Environment Variable Configuration
* Role-Based Access Control
* Input Validation

---

## Deployment

### Using PM2

```bash
pm2 start index.js --name sangeetha-backend
```

### Docker

Build:

```bash
docker build -t sangeetha-backend .
```

Run:

```bash
docker run -p 5000:5000 sangeetha-backend
```

---

## API Modules

| Module      | Description                |
| ----------- | -------------------------- |
| Auth        | Authentication APIs        |
| User        | User Management            |
| Admin       | Admin Management           |
| Products    | Product Operations         |
| Categories  | Category Management        |
| Collections | Product Collections        |
| Orders      | Order Management           |
| Cart        | Shopping Cart              |
| Wishlist    | Wishlist Management        |
| Coupons     | Discount Coupons           |
| Rewards     | Reward System              |
| Ratings     | Product Reviews            |
| Gallery     | Gallery Management         |
| Hero        | Homepage Hero Content      |
| FAQ         | Frequently Asked Questions |
| Newsletter  | Newsletter Subscription    |
| Contact Us  | Customer Queries           |
| Payment     | Razorpay Integration       |

---

## Author

**Nitish Kumar**

Backend Developer

GitHub: https://github.com/Nkc5

---

## License

This project is intended for educational and commercial use under the project owner's authorization.
