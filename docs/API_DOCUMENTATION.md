# API Reference Documentation — InfluencerHub

This document lists all active API routes, supported methods, authentication rules, parameter options, and sample JSON payloads.

---

## 1. Authentication Endpoints

### 1.1 User Registration
- **URL**: `/api/auth/register/`
- **Method**: `POST`
- **Auth required**: No
- **Request Body**:
  ```json
  {
    "username": "creator_test",
    "email": "test@creator.com",
    "password": "password123",
    "role": "CREATOR"
  }
  ```
- **Response**: `201 Created`

### 1.2 User Login (Get JWT Token Pair)
- **URL**: `/api/auth/login/`
- **Method**: `POST`
- **Auth required**: No
- **Request Body**:
  ```json
  {
    "username": "creator_test",
    "password": "password123"
  }
  ```
- **Response**: `200 OK`
  ```json
  {
    "access": "eyJhbGciOi...",
    "refresh": "eyJhbGciOi...",
    "user": {
      "id": 2,
      "username": "creator_test",
      "email": "test@creator.com",
      "role": "CREATOR"
    }
  }
  ```

---

## 2. Payments & Escrow Endpoints

### 2.1 Retrieve Wallet Balance & Transactions
- **URL**: `/api/payments/wallet/`
- **Method**: `GET`
- **Auth required**: Yes (Bearer Token)
- **Response**: `200 OK`
  ```json
  {
    "id": 1,
    "username": "test_business",
    "role": "BUSINESS",
    "balance": "5000.00",
    "transactions": [
      {
        "id": 3,
        "amount": "1000.00",
        "transaction_type": "DEPOSIT",
        "description": "Simulated Credit Card Deposit (Stripe Checkout)",
        "created_at": "2026-07-07T12:00:00Z"
      }
    ]
  }
  ```

### 2.2 Fund & Lock Escrow
- **URL**: `/api/payments/contracts/{contract_id}/lock/`
- **Method**: `POST`
- **Auth required**: Yes (Hiring Brand only)
- **Response**: `201 Created`
  ```json
  {
    "id": 1,
    "contract": 5,
    "contract_title": "Summer Campaign",
    "business": 3,
    "business_username": "test_business",
    "creator": 2,
    "creator_username": "test_creator",
    "amount": "1000.00",
    "status": "HELD"
  }
  ```

### 2.3 Release Escrow payout
- **URL**: `/api/payments/contracts/{contract_id}/release/`
- **Method**: `POST`
- **Auth required**: Yes (Hiring Brand only)
- **Response**: `200 OK`

---

## 3. AI Smart Features Endpoints

### 3.1 Brief suggestions generator
- **URL**: `/api/ai/brief/`
- **Method**: `POST`
- **Auth required**: Yes
- **Request Body**:
  ```json
  {
    "topic": "Smart home devices vlog",
    "budget": 1200
  }
  ```
- **Response**: `200 OK`
  ```json
  {
    "suggestion": "Generated sponsorship brief including deliverables..."
  }
  ```

---

## 4. Scraper Endpoints

### 4.1 Sync Social Statistics
- **URL**: `/api/creators/refresh/`
- **Method**: `POST`
- **Auth required**: Yes (Self Creator, or Administrator)
- **Response**: `200 OK`
  ```json
  {
    "id": 1,
    "followers": 120500,
    "bio": "Synced bio from platform metadata...",
    "posts": [
      {
        "id": 1,
        "content": "Public post content...",
        "likes": 1250,
        "comments": 45
      }
    ]
  }
  ```
