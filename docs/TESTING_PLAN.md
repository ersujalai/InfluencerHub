# Testing & Quality Assurance Plan — InfluencerHub

This document outlines the testing strategy, test suites, browser integration verification workflows, and execution instructions.

---

## 1. Testing Strategy

InfluencerHub deploys two layers of automated tests:
1. **Frontend Integration Tests (Playwright)**: Programmatically logs in, navigates React panels, clicks triggers, inputs forms, and captures dashboard screenshots to guarantee UI sanity.
2. **Backend Logic Tests (Python/Django)**: Directly calls views and model transactions to verify math logic, commission deductions, and authentication validation rules.

---

## 2. Automated Test Suite Registry

All test scripts are maintained in the app data directory for execution. The following 14 verification files are registered:

| Test Script | Description | Type |
| :--- | :--- | :--- |
| `verify_auth.py` | Validates register validation, login tokens, and access routes. | E2E Playwright |
| `verify_profiles.py` | Modifies creator pricing and business industries, asserting profile saves. | E2E Playwright |
| `verify_search.py` | Filters search cards by Tech category, base rate sorting, location string. | E2E Playwright |
| `verify_negotiation.py` | Runs negotiation loops (Pending -> Negotiating -> Accepted). | E2E Playwright |
| `verify_wallet.py` | Charges simulated credit cards, depositing money to wallets. | E2E Playwright |
| `verify_chat.py` | Launches twin context browser screens, sending WebSocket messages. | E2E Playwright |
| `verify_meeting.py` | Schedules online calls, generating random videocall room IDs. | E2E Playwright |
| `verify_contract.py` | Generates contract drafts, inputs e-signatures, creates milestones. | E2E Playwright |
| `verify_notifications.py` | Assigns star reviews and checks dashboard system alerts. | E2E Playwright |
| `verify_analytics.py` | Verifies Chart.js earnings trends and categories growth graphs. | E2E Playwright |
| `verify_ai_features.py` | Runs suggestions, pitches, and recommended influencer scores. | E2E Playwright |
| `verify_scraper.py` | Triggers BS4 crawlers and renders public posts grids. | E2E Playwright |
| `verify_admin.py` | Verifies admin tabs (Users, verifications, escrows, rates, categories). | E2E Playwright |
| `verify_commission.py` | Asserts exact platform commission calculations on payout release. | Django Unit Logic |

---

## 3. Running the Verification Tests

### 3.1 Prerequisite Packages
Install Playwright and Django test utilities inside the virtual environment:
```bash
pip install playwright requests
playwright install
```

### 3.2 Executing all tests
You can run any test script by invoking Python from the project root directory:
```bash
# Set PYTHONPATH for django environment imports
$env:PYTHONPATH="backend"
# Run backend logic test
python backend/scratch/verify_commission.py
# Run frontend browser test
python backend/scratch/verify_admin.py
```
*Note: Make sure the Django development server (port 8000) and frontend Vite server (port 5173) are running in the background before launching E2E Playwright tests.*
