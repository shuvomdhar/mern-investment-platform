# InvestPro — MERN Investment & Referral Platform

An enterprise-grade, high-performance, and secure investment and multi-level referral platform built using the MERN stack (MongoDB, Express.js, React.js, Node.js). 

This platform implements subscription tiers with daily ROI, an automated daily scheduler (cron job) for interest payments, a 5-level referral commission distribution system, and a premium dark glassmorphism dashboard containing interactive charts, transaction logs, and a recursive downline network tree diagram.

---

## Table of Contents
1. [Core Features](#core-features)
2. [Tech Stack & Architecture](#tech-stack--architecture)
3. [Project Directory Layout](#project-directory-layout)
4. [Environment Variables](#environment-variables)
5. [Database Schema & Models](#database-schema--models)
6. [API Architecture & Documentation](#api-architecture--documentation)
7. [Business Logic Implementations](#business-logic-implementations)
   - [Daily ROI Calculations & Idempotency](#1-daily-roi-calculations--idempotency)
   - [Multi-Level Referral Distribution](#2-multi-level-referral-distribution)
8. [Project Setup & Installation](#project-setup--installation)
9. [Development & Business Assumptions](#development--business-assumptions)

---

## Core Features
* **Tiered Investment Plans**: Automatic subscription allocation based on investment principal (Starter, Growth, Premium tiers).
* **Multi-Level Referral System**: Hierarchical recursive tree tracking downlines up to 5 levels deep, distributing instant credits to ancestors.
* **Idempotent Automated ROI**: Scheduled `node-cron` job processing daily returns at 12:00 AM UTC. Database-enforced compound index guards guarantee interest is never credited twice even if the job runs multiple times.
* **Premium Dark Dashboard**: React web portal styled with glassmorphism CSS, offering stats summaries, transaction logs, Recharts Area charts, and copyable referral invitation tools.
* **Midnight Simulation**: Built-in admin utility to manually run the daily ROI calculations and verify ledger updates on the fly.

---

## Tech Stack & Architecture
* **Backend**: Node.js & Express.js with a modular controller-service-route-model architecture.
* **Database**: MongoDB & Mongoose using compound indexing, atomic updates (`$inc`, `$set`), and bulk operations (`bulkWrite`, `insertMany` with `ordered:false`).
* **Frontend**: React.js with Vite, React Router DOM, Axios (with authorization interceptors), and Recharts.
* **Styling**: Vanilla CSS utilizing modern properties (flexbox, CSS grid, variables, backdrop filters for glassmorphism, animations).
* **Security**: JWT-based stateless authorization, password encryption using bcryptjs, request body sanitization, and CORS bindings.

---

## Project Directory Layout
```
mern-investment-platform/
├── backend/
│   ├── config/
│   │   └── db.js                  # Mongoose MongoDB connection config
│   ├── models/
│   │   ├── User.js                # User model with encryption, wallet state, & ref links
│   │   ├── Investment.js          # Investment model with amount-based plan tiering
│   │   ├── ReferralIncome.js      # Level-based income transaction ledger
│   │   └── ROIHistory.js          # Daily ROI transaction ledger with idempotency index
│   ├── services/
│   │   ├── roiService.js          # Idempotent ROI calculator engine
│   │   └── referralService.js     # Upward referral tree crawler & commission credit service
│   ├── controllers/
│   │   ├── authController.js      # Sign-up, Sign-in, and profile endpoints
│   │   ├── investmentController.js# Subscription creation and history fetch
│   │   ├── dashboardController.js # Aggregated statistics reports using aggregation pipelines
│   │   ├── referralController.js  # Direct listing, recursive tree JSON, & income history
│   │   └── roiController.js       # Daily returns logs
│   ├── routes/                    # API routes mapping
│   ├── middleware/                # JWT protector & global error handling
│   ├── jobs/
│   │   └── roiCron.js             # node-cron scheduler (daily at midnight UTC)
│   ├── server.js                  # Application entry point
│   ├── .env                       # Backend local configuration
│   └── seed.js                    # Core test script verifying multi-level logic and double-runs
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Sidebar.jsx        # Navigation & profile card (with clipboard actions)
│   │   │   └── ProtectedRoute.jsx # Authentication routing guard
│   │   ├── context/
│   │   │   └── AuthContext.jsx    # User session context & state synchronization
│   │   ├── services/
│   │   │   └── api.js             # Axios client with interceptors for auth tokens
│   │   ├── pages/
│   │   │   ├── Login.jsx          # Glassmorphism Sign-in page
│   │   │   ├── Register.jsx       # Registration form with optional referrer code
│   │   │   ├── Dashboard.jsx      # Financial stats grid, Area Chart, and simulation buttons
│   │   │   ├── Investments.jsx    # Live subscription modal, active tables & progress bars
│   │   │   ├── ROIHistory.jsx     # Paginated daily returns logs table
│   │   │   └── Referrals.jsx      # Downlines tables & recursive node tree folding branches
│   │   ├── index.css              # Custom variables stylesheet with animations
│   │   ├── App.jsx                # Layout, routes, and provider wrappers
│   │   └── main.jsx               # React entry point
│   ├── index.html                 # Entry HTML template
│   └── package.json               # Frontend dependencies & Vite configurations
└── README.md                      # Comprehensive documentation
```

---

## Environment Variables

### Backend (`backend/.env`)
Create a `.env` file inside the `backend` folder:
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/mern_investment_platform
JWT_SECRET='your-secret-code'
JWT_EXPIRES_IN=7d
NODE_ENV=development
```

---

## Database Schema & Models

```mermaid
erDiagram
    User ||--o{ Investment : "has"
    User ||--o{ ReferralIncome : "receives"
    User ||--o{ ReferralIncome : "generates (new subscription)"
    User ||--o{ ROIHistory : "earns"
    Investment ||--o{ ReferralIncome : "triggers"
    Investment ||--o{ ROIHistory : "pays"
    
    User {
        ObjectId id PK
        string fullName
        string email UK
        string mobile
        string password
        string referralCode UK
        ObjectId referredBy FK
        double walletBalance
        double totalROIEarned
        double totalLevelIncomeEarned
        string accountStatus
    }

    Investment {
        ObjectId id PK
        ObjectId userId FK
        double amount
        string planName
        int planDuration
        double dailyROIPercent
        date startDate
        date endDate
        double totalROIPaid
        string status
    }

    ReferralIncome {
        ObjectId id PK
        ObjectId receiverId FK
        ObjectId generatorId FK
        ObjectId investmentId FK
        int level
        double amount
        double percentage
        date date
    }

    ROIHistory {
        ObjectId id PK
        ObjectId userId FK
        ObjectId investmentId FK
        double amount
        double dailyROIPercent
        date date UK "compounded index"
        string status
    }
```

### Model Performance & Integrity Guardrails:
1. **User Schema**: Custom `pre-save` hook generates a unique 8-character uppercase referral code. Indexed on `email` and `referralCode` for $O(1)$ authentication and referral code validation.
2. **ROI History Schema**: Declares a **unique compound index** on `{ investmentId: 1, date: 1 }`. This acts as the database-level lock to ensure idempotency. Duplicate insertions for a specific date are rejected by MongoDB.

---

## API Architecture & Documentation

### Authentication Routes (`/api/auth`)
* **`POST /register`**  
  Registers a new account. Optional `referralCode` links the parent referrer.
  * Request Body:
    ```json
    {
      "fullName": "Alice Smith",
      "email": "alice@example.com",
      "mobile": "1234567890",
      "password": "password123",
      "referralCode": "F9535654"
    }
    ```
  * Response (201):
    ```json
    {
      "success": true,
      "message": "Registration successful.",
      "token": "eyJhbGciOiJIUzI1NiIs...",
      "user": { ... }
    }
    ```

* **`POST /login`**  
  Authenticates user credentials and returns a JWT.
  * Request Body:
    ```json
    {
      "email": "alice@example.com",
      "password": "password123"
    }
    ```

* **`GET /me`** (Protected)  
  Retrieves active session details and expands parent referrer info.

---

### Investment Routes (`/api/investments`)
* **`POST /`** (Protected)  
  Creates a new subscription. Plan parameters are auto-allocated.
  * Request Body:
    ```json
    { "amount": 10000 }
    ```
  * Response (201):
    ```json
    {
      "success": true,
      "message": "Investment created under Growth plan.",
      "investment": {
        "userId": "...",
        "amount": 10000,
        "planName": "Growth",
        "planDuration": 60,
        "dailyROIPercent": 0.8,
        "startDate": "2026-06-09T00:00:00.000Z",
        "endDate": "2026-08-08T00:00:00.000Z",
        "status": "active"
      }
    }
    ```

* **`GET /`** (Protected)  
  Returns all investments made by the logged-in user. Includes calculated progress percentages.

* **`GET /plans`** (Protected)  
  Returns available plans configuration metadata.

---

### Dashboard Routes (`/api/dashboard`)
* **`GET /`** (Protected)  
  Compiles totals, ROI history chart points (last 30 days), and the recent transaction feed.
  * Response (200):
    ```json
    {
      "success": true,
      "dashboard": {
        "walletBalance": 1250.00,
        "totalROIEarned": 450.00,
        "totalLevelIncomeEarned": 800.00,
        "totalInvested": 10000,
        "activeInvestments": 1,
        "completedInvestments": 0,
        "todayExpectedROI": 80.00,
        "referralCode": "AEE8D7E5"
      },
      "roiChart": [
        { "_id": "2026-06-09", "dailyROI": 80.00 }
      ],
      "recentROI": [ ... ],
      "recentReferralIncome": [ ... ]
    }
    ```

---

### Referral Routes (`/api/referrals`)
* **`GET /direct`** (Protected)  
  Lists direct level 1 referred users.
* **`GET /tree`** (Protected)  
  Returns a recursively structured downline tree up to 5 levels deep, containing nested referral lists.
* **`GET /income`** (Protected, Paginated)  
  Lists commission payments earned from downline registrations.

---

### ROI Routes (`/api/roi`)
* **`GET /history`** (Protected, Paginated)  
  Retrieves daily interest credit records.

---

### Admin Utility Routes (`/api/admin`)
* **`POST /trigger-roi`** (Protected/Dev Utility)  
  Manually triggers `processAllROI()` for testing purposes. Returns transaction processing metrics.

---

## Business Logic Implementations

### 1. Daily ROI Calculations & Idempotency
* **Scheduler**: Triggered every day at 12:00 AM server time (midnight UTC).
* **Processing Sequence**:
  1. Identifies all investments whose status is `'active'`, whose start date is before or equal to today, and whose end date is after or equal to today.
  2. Map-creates target `ROIHistory` structures with a normalized UTC midnight date representation (`Date.UTC(year, month, day)`).
  3. Executes `ROIHistory.insertMany(roiRecords, { ordered: false })`. 
     - **ordered: false** instructs MongoDB to continue writing other documents in the batch if a particular document fails.
     - **Idempotency Guarantee**: If the cron job runs twice, the unique compound index on `(investmentId, date)` blocks duplicate entries at the database level.
  4. Aggregate successfully inserted ROI logs by user ID and run a bulk update (`User.bulkWrite`) to increment the target users' `walletBalance` and `totalROIEarned`.
  5. Scans for investments whose end date has passed today, setting their status to `'completed'`.

### 2. Multi-Level Referral Distribution
* **Sequence**:
  1. Once an investment is successfully created, the backend starts a non-blocking crawler going up the user's referral ancestors chain.
  2. Crawls up to 5 levels (investor's parent `referredBy` is Level 1, parent's parent is Level 2, and so on).
  3. At each level, verifies if the parent's account status is `'active'`.
  4. Computes commission based on level rules:
     - Level 1: **5%**
     - Level 2: **3%**
     - Level 3: **2%**
     - Level 4: **1%**
     - Level 5: **0.5%**
  5. Saves a `ReferralIncome` record linking the receiver, generator, and investment.
  6. Atomically updates the receiver user's `walletBalance` and `totalLevelIncomeEarned` by running an `$inc` operation.
  7. Steps up to the next parent ancestor. Terminates early if the root ancestor is reached.

---

## Project Setup & Installation

### Prerequisites
* [Node.js](https://nodejs.org) (v18+)
* [MongoDB](https://www.mongodb.com) (Local instance running on port `27017` or Atlas connection string)

### Backend Setup
1. Open a terminal and navigate to the backend folder:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Configure environment variables in a `.env` file (see [Environment Variables](#environment-variables)).
4. Start the server in hot-reload development mode:
   ```bash
   npm run dev
   ```
   *The server starts on [http://localhost:5000](http://localhost:5000).*

### Database Verification & Logic Seed Test
Run the pre-configured database test script to verify that the referral chains, investment tiers, interest credits, and idempotency locks function correctly:
```bash
node seed.js
```
The console will log the full setup of a 5-level user network (User A → B → C → D → E), credit User E with an investment, distribute the commission shares, calculate daily ROI, and simulate a second run to demonstrate the duplicate protection.

### Frontend Setup
1. Open a new terminal and navigate to the frontend folder:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run the frontend development server:
   ```bash
   npm run dev
   ```
   *The application starts on [http://localhost:5173](http://localhost:5173).*

---

## Development & Business Assumptions
1. **Investment Lock-In**: Investments yield ROI daily during their active period. The principal amount is locked in for the duration of the plan and cannot be withdrawn early.
2. **Referral Qualification**: Only ancestors with an `'active'` status qualify to receive level referral commissions. Suspended users are skipped in the tree traversal, but the traversal continues to higher levels.
3. **Date Normalization**: All investment start times, end times, and interest dates are normalized to midnight UTC to prevent local timezone offsets on the server from causing premature or delayed payouts.
4. **Immediate Distribution**: Referral level income is calculated and credited instantly upon subscription creation, while daily returns are credited at midnight UTC.
