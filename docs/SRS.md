# Software Requirements Specification (SRS) — InfluencerHub

This document provides a detailed overview of the system scope, user roles, functional requirements, and non-functional requirements for the **InfluencerHub** platform.

---

## 1. Introduction

### 1.1 Scope
InfluencerHub is a secure campaign matchmaking and payment platform that enables brands to discover social media creators, negotiate sponsorship details, lock budgets in escrow wallets, collaborate in real-time, execute e-signed agreements, and track growth analytics.

### 1.2 System Actors
- **Business (Brand)**: Funds campaigns, schedules meetings, negotiates contracts, and reviews creators.
- **Creator (Influencer)**: Builds a portfolio, sets collaboration pricing, posts public channel feeds, receives payments, and negotiates campaign requests.
- **Super Administrator**: Configures platform fees, manages verification approvals, blocks abusive users, and overrides disputed escrows.

---

## 2. User Roles & Permissions

| Role | Permissions |
| :--- | :--- |
| **Anonymous** | Sign up, Log in, view public marketing landing pages. |
| **Business** | Manage brand profile, deposit funds, search creators, propose campaign deals, sign contracts, lock escrow, message creators, scheduler, write reviews. |
| **Creator** | Configure profile, sync social statistics via scraper, receive invitations, negotiate proposals, sign contracts, release payout on deliverables, message businesses, schedule meetings. |
| **Admin** | Access metrics panel, toggle block/unblock users, verify creators, manual override release/refund of held escrows, adjust global commission rate, add niche categories. |

---

## 3. Functional Requirements

### 3.1 Authentication & Profiles
- **Authentication**: JWT token storage, refresh token blacklist, password validations.
- **Creator Profile**: Custom fields for portfolio links, languages, categories (Tech, Lifestyle, Beauty, etc.), follower totals, location, base pricing, and verification badges.
- **Business Profile**: Fields for company name, size, industry, location, bio, and website URL.

### 3.2 Search & Discovery
- Filter creators by niche category, follower ranges, base rates, location keywords.
- Sort results by username, followers counts, and pricing.

### 3.3 Negotiation & Escrow Payments
- Propose campaign requests with title, budget, description, milestones list.
- Double-wallet setup: Businesses can deposit simulation credits and fund active contracts to HELD escrows.
- On escrow release, a platform commission fee is dynamically calculated and subtracted, and net funds are moved to the creator's wallet.

### 3.4 Collaboration & Real-Time Utilities
- Chat system utilizing WebSockets channels.
- Scheduler integrating video call invites with meeting descriptions, titles, links, and times.
- E-signatures validating business and creator signatures before locking contracts.
- Review system enabling stars rating (1-5) and text descriptions on campaign completion.

---

## 4. Non-Functional Requirements

- **Security**: Strict XSS filters, nosniff headers, X-Frame DENY options, rate limiting (20/min anon, 500/min user), and JWT authentication guards on APIs.
- **Scale**: Containerized Docker setup with decoupled Vite frontend (Nginx built) and Daphne ASGI backend server.
- **Data Integrity**: SQLite multi-thread file transactions with rollback operations on payment escrow moves.
