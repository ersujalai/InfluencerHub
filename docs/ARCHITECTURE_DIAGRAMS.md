# Architecture & UML Diagrams — InfluencerHub

This document visualizes the system architecture, use case patterns, model class structures, and transaction sequence flows.

---

## 1. System Architecture Diagram

```mermaid
graph TD
    Client[Web Browser / React client] -->|Port 5173 / HTTP & WebSockets| Nginx[Nginx Reverse Proxy]
    Nginx -->|Static files| NginxStatic[Nginx HTML Server]
    Nginx -->|/api/* requests| Daphne[Daphne ASGI Server]
    Nginx -->|/ws/* channels| Daphne
    Daphne -->|Channels / ws/| RedisMock[In-Memory Channels Layer]
    Daphne -->|Django ORM| SQLite[(SQLite Database)]
    Daphne -->|AI helper API| AI[OpenAI / Gemini API]
    Daphne -->|BS4 Scraper| SocialPlatforms[Social Media Pages]
```

---

## 2. Use Case Diagram

```mermaid
left_to_right_direction
actor Brand
actor Creator
actor Admin

rectangle InfluencerHub {
    Brand --> (Search Creators)
    Brand --> (Deposit Funds)
    Brand --> (Propose Campaigns)
    Brand --> (Fund active escrows)
    Brand --> (Message in real-time)
    Brand --> (Scheduler meeting video calls)
    Brand --> (E-sign contract)
    Brand --> (Review Creator)

    Creator --> (Configure portfolios & niches)
    Creator --> (Accept & negotiate offers)
    Creator --> (Sync social stats via Scraper)
    Creator --> (Scheduler meeting video calls)
    Creator --> (E-sign contract)
    Creator --> (Release payouts to wallet)
    Creator --> (Withdraw funds)

    Admin --> (Toggle block/unblock users)
    Admin --> (Verify creators)
    Admin --> (Manual escrow release/refund overrides)
    Admin --> (Adjust global commission rates)
    Admin --> (Register niche categories)
}
```

---

## 3. Sequence Diagram — Escrow Funding & Payout Release

This flow details a successful contract negotiation, signature cycle, wallet escrow locking, and release payout with platform commission subtraction:

```mermaid
sequence_type
sequenceDiagram
    autonumber
    actor Business
    actor Creator
    participant API as API Server (Daphne)
    participant DB as SQLite DB
    participant Wallet as Wallet Ledger

    Business->>API: Propose Campaign Request (budget: $1,000)
    API->>DB: Save CampaignRequest (status: PENDING)
    Creator->>API: Accept & Sign Contract
    Business->>API: Sign Contract
    API->>DB: Save Contract (status: SIGNED)

    Business->>API: Fund Escrow (POST /api/payments/contracts/{id}/lock/)
    API->>Wallet: Deduct $1,000 from Business Wallet
    API->>DB: Create Escrow (status: HELD, amount: $1,000)
    API->>Business: Return Escrow Locked Confirmation

    Note over Business, Creator: Collaboration occurs... Deliverables completed.

    Business->>API: Release Payout (POST /api/payments/contracts/{id}/release/)
    API->>DB: Fetch PlatformSettings (Commission Rate: 12.50%)
    API->>Wallet: Calculate Commission ($125) and Net Payout ($875)
    API->>Wallet: Credit Creator Wallet with $875
    API->>DB: Update Escrow (status: RELEASED)
    API->>DB: Update Contract (status: COMPLETED)
    API->>Creator: Payout Released Notification
```
