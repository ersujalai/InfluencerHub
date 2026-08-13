"""
Intent-Based Offline Assistant for InfluencerHub.
Provides instant, intelligent, structured responses without external API calls.
"""

import re

# Defined Intents with pattern matchers and structured responses
INTENT_RULES = [
    {
        "intent": "PAYMENT_DEPOSIT",
        "keywords": [r"deposit", r"add money", r"top up", r"fund wallet", r"upi", r"gpay", r"card deposit", r"net banking"],
        "response": (
            "**How to Deposit Funds on InfluencerHub:**\n\n"
            "1. Navigate to **Payments** (Wallet) in your side navigation bar.\n"
            "2. Click the **Deposit** button to launch the checkout modal.\n"
            "3. Choose your preferred payment method:\n"
            "   - **GPay / PhonePe / UPI**: Scan the active QR code or enter your UPI ID.\n"
            "   - **Credit / Debit Card**: Supports Visa, MasterCard, RuPay, and Amex with 3D card preview.\n"
            "   - **Net Banking**: Select your bank and authenticate via simulated portal.\n"
            "4. Your spendable balance will update immediately upon completion."
        )
    },
    {
        "intent": "PAYMENT_WITHDRAW",
        "keywords": [r"withdraw", r"payout", r"cash out", r"transfer to bank", r"bank account", r"paypal"],
        "response": (
            "**Withdrawing Earnings (Creators):**\n\n"
            "1. Open the **Payments** panel from your dashboard.\n"
            "2. Click **Withdraw** on your spendable balance card.\n"
            "3. Enter your desired withdrawal amount and destination account (Bank Account / PayPal).\n"
            "4. Submissions are processed securely into your registered financial account."
        )
    },
    {
        "intent": "ESCROW_SYSTEM",
        "keywords": [r"escrow", r"milestone", r"security deposit", r"held funds", r"release money", r"payment security"],
        "response": (
            "**InfluencerHub Escrow Protection System:**\n\n"
            "• **Brand Protection**: Funds for accepted contracts are locked in Escrow (`HELD` status).\n"
            "• **Creator Guarantee**: Influencers work with confidence knowing campaign funds are secured.\n"
            "• **Milestone Releases**: Once deliverables are submitted and approved, funds are automatically transferred from Escrow to the Creator's wallet."
        )
    },
    {
        "intent": "CAMPAIGN_CREATE",
        "keywords": [r"create campaign", r"post offer", r"send request", r"start campaign", r"new brief", r"collaboration request"],
        "response": (
            "**Launching a Campaign (Brands):**\n\n"
            "1. Go to **Find Creators** to browse creator profiles.\n"
            "2. Select an influencer and click **Send Request** (or use AI Brief Assistant).\n"
            "3. Set your project title, brief description, budget (₹), and submission deadline.\n"
            "4. Once sent, track negotiation and acceptance progress in **Campaign Offers**."
        )
    },
    {
        "intent": "NEGOTIATION",
        "keywords": [r"negotiate", r"counter offer", r"change budget", r"adjust terms", r"bargain", r"negotiating"],
        "response": (
            "**Negotiating Campaign Terms:**\n\n"
            "1. Navigate to **Campaign Offers**.\n"
            "2. Select the campaign request in `NEGOTIATING` status.\n"
            "3. Enter your proposed counter-budget (₹) and updated requirements description.\n"
            "4. The opposite party receives an instant notification to review and accept or counter."
        )
    },
    {
        "intent": "CREATOR_SEARCH",
        "keywords": [r"find creator", r"search influencer", r"filter creators", r"category filter", r"followers", r"niche"],
        "response": (
            "**Searching & Filtering Creators:**\n\n"
            "1. Open **Find Creators** from your sidebar.\n"
            "2. Use search keywords (username, bio) or filters (Category, Followers, Pricing, Location).\n"
            "3. Use the **AI Recommender** for automated smart matching based on campaign criteria."
        )
    },
    {
        "intent": "CONTRACT_SIGN",
        "keywords": [r"sign contract", r"contract terms", r"signature", r"agreement", r"contract draft"],
        "response": (
            "**Signing Contracts:**\n\n"
            "1. When a campaign offer is accepted, a Contract Draft is generated automatically.\n"
            "2. Open the **Contract Details** page.\n"
            "3. Both Brand and Creator enter their digital signatures.\n"
            "4. Once dual signatures are captured, the contract transitions to `SIGNED` status."
        )
    },
    {
        "intent": "DASHBOARD_METRICS",
        "keywords": [r"dashboard", r"analytics", r"metrics", r"stats", r"completion rate", r"total spent", r"total earned"],
        "response": (
            "**Dashboard & Performance Analytics:**\n\n"
            "• **Brand Dashboard**: Tracks total campaign spend, active escrows, hired categories, and AI insights.\n"
            "• **Creator Dashboard**: Tracks total earnings, follower growth projections, active deliverables, and rating breakdown.\n"
            "• **Admin Dashboard**: Provides platform-wide volume metrics, user approvals, and audit logs."
        )
    },
    {
        "intent": "PROFILE_SETTINGS",
        "keywords": [r"edit profile", r"avatar", r"update bio", r"change password", r"settings", r"portfolio"],
        "response": (
            "**Managing Profile & Settings:**\n\n"
            "1. Click your Profile / Avatar icon in the top right header.\n"
            "2. Select **Profile Settings** to update your bio, social links, portfolio items, or pricing.\n"
            "3. Go to **Security Settings** to update your account password."
        )
    },
    {
        "intent": "NOTIFICATIONS",
        "keywords": [r"notification", r"alert", r"bell icon", r"unread messages", r"meeting alert"],
        "response": (
            "**Real-time Notifications:**\n\n"
            "• Receive instant WebSocket alerts for new messages, counter-offers, contract signatures, milestone approvals, and video meetings.\n"
            "• Click the **Notification Bell** in the top bar to inspect unread alerts."
        )
    },
    {
        "intent": "FAQ_SUPPORT",
        "keywords": [r"contact", r"help", r"support", r"email", r"faq", r"influencerhub", r"what is"],
        "response": (
            "**About InfluencerHub:**\n\n"
            "InfluencerHub is a SaaS marketplace connecting Indian creators with brands.\n\n"
            "• **Support Email**: support@influencerhub.com\n"
            "• **Key Features**: AI Matching, Escrow Funds Protection, WebRTC Meetings, Real-time Chat, Contract Management."
        )
    }
]

def get_intent_offline_response(query: str) -> str:
    """
    Evaluates user query against intent patterns and returns a structured offline response.
    """
    clean_query = query.lower().strip()
    
    # Check for direct greetings
    if clean_query in ["hi", "hello", "hey", "greetings", "good morning", "good evening"]:
        return (
            "Hello! I am your InfluencerHub AI Support Assistant. "
            "How may I assist you with payments, campaigns, escrow funds, or creator discovery today?"
        )
        
    for rule in INTENT_RULES:
        for pattern in rule["keywords"]:
            if re.search(pattern, clean_query):
                return rule["response"]

    # Fallback intent-aware response
    return (
        "**InfluencerHub Support Assistant:**\n\n"
        "Here are common tasks I can help you with:\n"
        "- **Wallet & Payments**: Ask *'How do I deposit money?'* or *'How does escrow work?'*\n"
        "- **Campaigns & Offers**: Ask *'How to launch a campaign?'* or *'How to negotiate?'*\n"
        "- **Creators & Discovery**: Ask *'How to search for creators?'*\n"
        "- **Contracts & Meetings**: Ask *'How to sign contracts?'*\n\n"
        "Please feel free to ask any specific question!"
    )
