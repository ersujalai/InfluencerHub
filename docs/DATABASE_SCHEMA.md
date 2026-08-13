# Database Schema & ER Diagram — InfluencerHub

This document outlines the SQLite database structure, table definitions, model fields, constraints, and relationships.

---

## 1. Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    USER {
        int id PK
        string username
        string email
        string password
        string role
        boolean is_active
        boolean is_staff
        datetime date_joined
    }
    
    CREATOR_PROFILE {
        int id PK
        int user_id FK
        string category
        decimal pricing
        int followers
        decimal engagement_rate
        string location
        string bio
        string languages
        string portfolio
        string social_links
        boolean is_verified
        string avatar
    }

    CREATOR_POST {
        int id PK
        int profile_id FK
        string content
        string image_url
        int likes
        int comments
        datetime created_at
    }

    BUSINESS_PROFILE {
        int id PK
        int user_id FK
        string company_name
        string industry
        string company_size
        string website
        string location
        string bio
        string logo
    }

    CAMPAIGN_REQUEST {
        int id PK
        int business_id FK
        int creator_id FK
        int sender_id FK
        string title
        string description
        decimal budget
        date deadline
        string status
    }

    CONTRACT {
        int id PK
        int campaign_request_id FK
        string title
        string brief
        decimal budget
        date deadline
        string business_signature
        string creator_signature
        datetime signed_at
        string status
    }

    CAMPAIGN_MILESTONE {
        int id PK
        int contract_id FK
        string title
        string description
        string status
    }

    WALLET {
        int id PK
        int user_id FK
        decimal balance
        datetime updated_at
    }

    ESCROW {
        int id PK
        int contract_id FK
        int business_id FK
        int creator_id FK
        decimal amount
        string status
    }

    TRANSACTION {
        int id PK
        int wallet_id FK
        decimal amount
        string transaction_type
        string description
        datetime created_at
    }

    PLATFORM_SETTINGS {
        int id PK
        decimal commission_rate
        datetime updated_at
    }

    CHAT_MESSAGE {
        int id PK
        int sender_id FK
        int recipient_id FK
        string content
        datetime created_at
    }

    MEETING {
        int id PK
        int organizer_id FK
        int guest_id FK
        string title
        string description
        datetime date_time
        string room_name
        string status
    }

    NOTIFICATION {
        int id PK
        int user_id FK
        string notification_type
        string title
        string message
        boolean is_read
        int related_id
        datetime created_at
    }

    REVIEW {
        int id PK
        int contract_id FK
        int reviewer_id FK
        int reviewee_id FK
        int rating
        string comment
        datetime created_at
    }

    USER ||--|| CREATOR_PROFILE : "has profile"
    USER ||--|| BUSINESS_PROFILE : "has profile"
    USER ||--|| WALLET : "owns"
    USER ||--o{ CAMPAIGN_REQUEST : "sends/receives"
    USER ||--o{ ESCROW : "funds/receives"
    USER ||--o{ CHAT_MESSAGE : "sends"
    USER ||--o{ MEETING : "hosts/joins"
    USER ||--o{ NOTIFICATION : "receives"
    USER ||--o{ REVIEW : "writes/receives"

    CREATOR_PROFILE ||--o{ CREATOR_POST : "contains scraper feeds"
    CAMPAIGN_REQUEST ||--|| CONTRACT : "links to"
    CONTRACT ||--o{ CAMPAIGN_MILESTONE : "has"
    CONTRACT ||--|| ESCROW : "escrow budget"
    CONTRACT ||--o{ REVIEW : "has reviews"
    WALLET ||--o{ TRANSACTION : "records transactions"
```

---

## 2. Table Definitions & Field Types

### 2.1 User Table (`authentication_user`)
- Maps users authentication details and global roles.
- Fields:
  - `id` (int, PK)
  - `username` (varchar)
  - `email` (varchar)
  - `password` (varchar)
  - `role_id` (int, FK -> authentication_role)
  - `is_active` (boolean)
  - `is_staff` (boolean)
  - `date_joined` (datetime)

### 2.2 Creator Profile Table (`creators_creatorprofile`)
- Stores creator portfolio configurations, categories, metrics, and verification flags.
- Fields:
  - `user_id` (int, FK, unique)
  - `category` (varchar)
  - `pricing` (decimal, 12, 2)
  - `followers` (int)
  - `engagement_rate` (decimal, 5, 2)
  - `location` (varchar)
  - `languages` (text, JSON-stringified)
  - `portfolio` (text, JSON-stringified)
  - `social_links` (text, JSON-stringified)
  - `is_verified` (boolean)
  - `avatar` (varchar)

### 2.3 Creator Post Table (`creators_creatorpost`)
- SQLite storage for BS4-crawled creator public social channel feeds.
- Fields:
  - `id` (int, PK)
  - `profile_id` (int, FK)
  - `content` (text)
  - `image_url` (varchar)
  - `likes` (int)
  - `comments` (int)
  - `created_at` (datetime)

### 2.4 Wallet Table (`payments_wallet`)
- Virtual currency storage for businesses deposits and payout releases.
- Fields:
  - `id` (int, PK)
  - `user_id` (int, FK, unique)
  - `balance` (decimal, 12, 2)

### 2.5 Escrow Table (`payments_escrow`)
- Locks contract payments securely in held state until deliverables complete.
- Fields:
  - `id` (int, PK)
  - `contract_id` (int, FK, unique)
  - `business_id` (int, FK)
  - `creator_id` (int, FK)
  - `amount` (decimal, 12, 2)
  - `status` (varchar, HELD/RELEASED/REFUNDED)
