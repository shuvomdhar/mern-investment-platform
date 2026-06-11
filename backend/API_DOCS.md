# InvestPro Platform — API Documentation

## Base URL
```
http://localhost:5000/api
```

## Authentication
All protected endpoints require a JWT Bearer token in the `Authorization` header:
```
Authorization: Bearer <your_jwt_token>
```

---

## Auth APIs

### POST `/auth/register`
Register a new user account.

**Request Body:**
```json
{
  "fullName": "John Doe",
  "email": "john@example.com",
  "mobile": "9876543210",
  "password": "password123",
  "referralCode": "A1B2C3D4"  // optional — parent's referral code
}
```

**Success Response (201):**
```json
{
  "success": true,
  "message": "Registration successful.",
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "_id": "6650a1b2...",
    "fullName": "John Doe",
    "email": "john@example.com",
    "mobile": "9876543210",
    "referralCode": "E5F6G7H8",
    "referredBy": "6650a0c1...",
    "walletBalance": 0,
    "totalROIEarned": 0,
    "totalLevelIncomeEarned": 0,
    "accountStatus": "active",
    "createdAt": "2026-06-09T12:00:00.000Z"
  }
}
```

---

### POST `/auth/login`
Authenticate a user and receive a JWT.

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "password123"
}
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Login successful.",
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": { ... }
}
```

---

### GET `/auth/me` 🔒
Get the currently authenticated user's profile.

**Success Response (200):**
```json
{
  "success": true,
  "user": {
    "_id": "6650a1b2...",
    "fullName": "John Doe",
    "email": "john@example.com",
    "referredBy": {
      "_id": "6650a0c1...",
      "fullName": "Jane Smith",
      "email": "jane@example.com",
      "referralCode": "A1B2C3D4"
    },
    "walletBalance": 125.50,
    "totalROIEarned": 75.00,
    "totalLevelIncomeEarned": 50.50,
    "referralCode": "E5F6G7H8"
  }
}
```

---

## Investment APIs 🔒

### POST `/investments`
Create a new investment. Plan is auto-selected based on amount.

| Amount Range | Plan | Daily ROI | Duration |
|---|---|---|---|
| 100 – 4,999 | Starter | 0.5% | 30 days |
| 5,000 – 24,999 | Growth | 0.8% | 60 days |
| 25,000+ | Premium | 1.0% | 90 days |

**Request Body:**
```json
{
  "amount": 10000
}
```

**Success Response (201):**
```json
{
  "success": true,
  "message": "Investment created under Growth plan.",
  "investment": {
    "_id": "6650b1c2...",
    "userId": "6650a1b2...",
    "amount": 10000,
    "planName": "Growth",
    "planDuration": 60,
    "dailyROIPercent": 0.8,
    "startDate": "2026-06-09T12:00:00.000Z",
    "endDate": "2026-08-08T12:00:00.000Z",
    "status": "active"
  },
  "plan": {
    "name": "Growth",
    "dailyROIPercent": 0.8,
    "duration": 60,
    "expectedTotalROI": 4800
  }
}
```

---

### GET `/investments`
List authenticated user's investments. Optional filter: `?status=active|completed|cancelled`

**Success Response (200):**
```json
{
  "success": true,
  "count": 2,
  "investments": [
    {
      "_id": "6650b1c2...",
      "amount": 10000,
      "planName": "Growth",
      "dailyROIPercent": 0.8,
      "startDate": "2026-06-09",
      "endDate": "2026-08-08",
      "status": "active",
      "daysElapsed": 5,
      "progressPercent": 8,
      "expectedDailyROI": "80.00"
    }
  ]
}
```

---

### GET `/investments/plans`
Get all available investment plans.

---

## Dashboard API 🔒

### GET `/dashboard`
Returns aggregated financial summary with chart data.

**Success Response (200):**
```json
{
  "success": true,
  "dashboard": {
    "walletBalance": 1250.50,
    "totalROIEarned": 800.00,
    "totalLevelIncomeEarned": 450.50,
    "totalInvested": 35000,
    "activeInvestments": 2,
    "completedInvestments": 1,
    "todayExpectedROI": 130.00,
    "referralCode": "E5F6G7H8"
  },
  "roiChart": [
    { "_id": "2026-06-01", "dailyROI": 80 },
    { "_id": "2026-06-02", "dailyROI": 80 }
  ],
  "recentROI": [ ... ],
  "recentReferralIncome": [ ... ]
}
```

---

## Referral APIs 🔒

### GET `/referrals/direct`
Get direct (level 1) referrals.

### GET `/referrals/tree`
Get complete nested referral tree (up to 5 levels).

**Success Response (200):**
```json
{
  "success": true,
  "directCount": 3,
  "totalDownline": 12,
  "tree": [
    {
      "_id": "...",
      "fullName": "Alice",
      "level": 1,
      "referrals": [
        {
          "fullName": "Bob",
          "level": 2,
          "referrals": []
        }
      ]
    }
  ]
}
```

### GET `/referrals/income?page=1&limit=20`
Get paginated referral income history.

---

## ROI APIs 🔒

### GET `/roi/history?page=1&limit=20`
Get paginated ROI credit history.

---

## Admin APIs

### POST `/admin/trigger-roi`
Manually trigger ROI processing (dev/testing only).

**Success Response (200):**
```json
{
  "success": true,
  "message": "ROI processing completed.",
  "result": {
    "processed": 5,
    "skipped": 0,
    "usersUpdated": 3,
    "expiredInvestments": 0,
    "errors": 0
  }
}
```

---

## Error Responses

All errors follow this format:
```json
{
  "success": false,
  "message": "Error description here."
}
```

| Status Code | Meaning |
|---|---|
| 400 | Bad Request / Validation Error |
| 401 | Unauthorized / Invalid Token |
| 403 | Forbidden / Account Suspended |
| 404 | Route Not Found |
| 500 | Internal Server Error |
