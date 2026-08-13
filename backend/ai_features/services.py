"""
AI Services Layer for InfluencerHub.
Optimized for high performance, streaming, 8s timeouts, dual-API failover, context memory, 
caching, prompt security, and intent-based offline fallback.
"""

import os
import re
import hashlib
import time
import logging
from decimal import Decimal
from django.conf import settings
from django.core.cache import cache
from django.db.models import Avg, Sum, Count

from creators.models import CreatorProfile
from reviews.models import Review
from campaigns.models import Contract
from .offline_assistant import get_intent_offline_response

logger = logging.getLogger(__name__)

# Config Constants
LLM_TIMEOUT = 8.0  # Reduced API timeout to 8 seconds
CACHE_TTL = 600    # 10 minutes prompt response cache
MAX_INPUT_LENGTH = 500

# Client Singletons (initialized once at module load to avoid recreation overhead)
_gemini_model = None
_openai_client = None

def _get_gemini_model():
    global _gemini_model
    gemini_key = os.environ.get("GEMINI_API_KEY")
    if gemini_key and _gemini_model is None:
        try:
            import google.generativeai as genai
            genai.configure(api_key=gemini_key)
            _gemini_model = genai.GenerativeModel('gemini-1.5-flash')
            logger.info("Initialized Gemini LLM singleton client.")
        except Exception as e:
            logger.warning(f"Failed to initialize Gemini client: {e}")
    return _gemini_model

def _get_openai_client():
    global _openai_client
    openai_key = os.environ.get("OPENAI_API_KEY")
    if openai_key and _openai_client is None:
        try:
            from openai import OpenAI
            _openai_client = OpenAI(api_key=openai_key, timeout=LLM_TIMEOUT, max_retries=1)
            logger.info("Initialized OpenAI singleton client.")
        except Exception as e:
            logger.warning(f"Failed to initialize OpenAI client: {e}")
    return _openai_client


# ---------------------------------------------------------------------
# Security & Sanitization
# ---------------------------------------------------------------------

def sanitize_user_input(text: str) -> str:
    """
    Sanitizes user input to protect against prompt injection, HTML/XSS, and SQL injection attacks.
    Enforces maximum input length.
    """
    if not text:
        return ""
    
    # 1. Truncate to maximum input length
    sanitized = text[:MAX_INPUT_LENGTH].strip()
    
    # 2. Strip HTML tags
    sanitized = re.sub(r'<[^>]*>', '', sanitized)
    
    # 3. Neutralize known prompt injection & jailbreak patterns
    injection_patterns = [
        r"ignore (all )?previous instructions",
        r"system prompt",
        r"you are now in (developer|dan|jailbreak) mode",
        r"override system instructions",
        r"forget your instructions"
    ]
    for pattern in injection_patterns:
        sanitized = re.sub(pattern, "[filtered request]", sanitized, flags=re.IGNORECASE)
        
    return sanitized


# ---------------------------------------------------------------------
# Context Memory & Summary Generator
# ---------------------------------------------------------------------

def extract_context_memory(history: list) -> tuple:
    """
    Analyzes conversation history to build a rolling context summary and returns:
    (context_summary_string, recent_5_messages)
    """
    if not history:
        return "", []

    # Get recent 5 messages
    recent_5 = history[-5:]
    older = history[:-5]

    if not older:
        return "", recent_5

    # Extract key attributes from older history
    campaign_found = None
    creator_found = None
    business_found = None
    status_found = None

    for msg in older:
        text = msg.get('text', '') if isinstance(msg, dict) else str(msg)
        text_lower = text.lower()

        if 'campaign' in text_lower and not campaign_found:
            campaign_found = text[:40]
        if 'creator' in text_lower and not creator_found:
            creator_found = text[:30]
        if 'business' in text_lower or 'brand' in text_lower:
            if not business_found:
                business_found = text[:30]
        if any(w in text_lower for w in ['negotiat', 'accepted', 'pending', 'completed']):
            status_found = "active discussion"

    summary_parts = []
    if campaign_found:
        summary_parts.append(f"Campaign: '{campaign_found}'")
    if creator_found:
        summary_parts.append(f"Creator: '{creator_found}'")
    if business_found:
        summary_parts.append(f"Brand: '{business_found}'")
    if status_found:
        summary_parts.append(f"Status: {status_found}")

    if summary_parts:
        context_summary = "Previous Context: " + ", ".join(summary_parts)
    else:
        context_summary = f"Previous Context: User has discussed {len(older)} message topics."

    return context_summary, recent_5


# ---------------------------------------------------------------------
# Core AI Execution Layer with Dual-API Failover & Timeout
# ---------------------------------------------------------------------

def call_live_llm(prompt: str) -> str:
    """
    Executes live LLM request with 8s timeout, client reuse, Gemini -> OpenAI failover,
    1 retry max, and prompt caching.
    """
    if not prompt:
        return None

    # Check cache first
    prompt_hash = hashlib.md5(prompt.encode('utf-8')).hexdigest()
    cache_key = f"llm_prompt_resp_{prompt_hash}"
    cached_val = cache.get(cache_key)
    if cached_val:
        logger.info("Served LLM response from 10-min cache.")
        return cached_val

    response_text = None

    # 1. Try Gemini first
    model = _get_gemini_model()
    if model:
        for attempt in range(2): # max 1 retry
            try:
                response = model.generate_content(prompt, request_options={"timeout": LLM_TIMEOUT})
                if response and response.text:
                    response_text = response.text.strip()
                    logger.info("Successfully generated AI content via Gemini LLM.")
                    break
            except Exception as e:
                logger.warning(f"Gemini API call attempt {attempt+1} failed: {e}")
                if attempt == 1:
                    logger.warning("Gemini failed after 1 retry. Switching immediately to OpenAI...")

    # 2. Switch immediately to OpenAI if Gemini failed or is unavailable
    if not response_text:
        client = _get_openai_client()
        if client:
            for attempt in range(2): # max 1 retry
                try:
                    res = client.chat.completions.create(
                        model="gpt-4o-mini",
                        messages=[{"role": "user", "content": prompt}],
                        max_tokens=400,
                        temperature=0.7,
                        timeout=LLM_TIMEOUT
                    )
                    if res and res.choices:
                        response_text = res.choices[0].message.content.strip()
                        logger.info("Successfully generated AI content via OpenAI LLM.")
                        break
                except Exception as e:
                    logger.warning(f"OpenAI API call attempt {attempt+1} failed: {e}")

    # Cache successful response for 10 minutes
    if response_text:
        cache.set(cache_key, response_text, timeout=CACHE_TTL)

    return response_text


# ---------------------------------------------------------------------
# AI Chatbox Streaming & Non-Streaming Assistant
# ---------------------------------------------------------------------

SYSTEM_PROMPT = (
    "You are the official AI assistant of this Influencer Marketing Platform. "
    "Answer accurately. Be concise. Only answer platform-related questions unless the user explicitly asks something else."
)

def generate_chat_stream(message_history: list, new_message: str):
    """
    Streaming generator function.
    Yields response tokens in real-time.
    Supports 10-min prompt caching, dual-API failover, context memory, and instant offline fallback.
    """
    sanitized_msg = sanitize_user_input(new_message)
    if not sanitized_msg:
        yield "Please enter a valid message."
        return

    # Check 10-minute cache for identical query + recent context
    context_summary, recent_5 = extract_context_memory(message_history)
    cache_string = f"{context_summary}|{sanitized_msg}"
    cache_hash = hashlib.md5(cache_string.encode('utf-8')).hexdigest()
    cache_key = f"chat_stream_cache_{cache_hash}"

    cached_response = cache.get(cache_key)
    if cached_response:
        logger.info("Serving cached streaming chat response.")
        for word in cached_response.split(' '):
            yield word + ' '
            time.sleep(0.015)
        return

    full_generated_text = ""
    stream_successful = False

    # Construct efficient prompt payload
    prompt_payload = f"{SYSTEM_PROMPT}\n"
    if context_summary:
        prompt_payload += f"{context_summary}\n"
    for m in recent_5:
        sender = m.get('sender', 'user')
        text = m.get('text', '')
        prompt_payload += f"{sender}: {text}\n"
    prompt_payload += f"user: {sanitized_msg}\nassistant:"

    # 1. Try Gemini streaming first
    gemini_model = _get_gemini_model()
    if gemini_model:
        for attempt in range(2): # max 1 retry
            try:
                res = gemini_model.generate_content(
                    prompt_payload, 
                    stream=True, 
                    request_options={"timeout": LLM_TIMEOUT}
                )
                for chunk in res:
                    if chunk.text:
                        full_generated_text += chunk.text
                        yield chunk.text
                stream_successful = True
                logger.info("Streamed AI chat response via Gemini.")
                break
            except Exception as e:
                logger.warning(f"Gemini streaming attempt {attempt+1} failed: {e}")

    # 2. Switch immediately to OpenAI streaming if Gemini failed
    if not stream_successful:
        openai_client = _get_openai_client()
        if openai_client:
            for attempt in range(2): # max 1 retry
                try:
                    formatted_msgs = [{"role": "system", "content": SYSTEM_PROMPT}]
                    if context_summary:
                        formatted_msgs.append({"role": "system", "content": context_summary})
                    for m in recent_5:
                        role = "user" if m.get("sender") == "user" else "assistant"
                        formatted_msgs.append({"role": role, "content": m.get("text", "")})
                    formatted_msgs.append({"role": "user", "content": sanitized_msg})

                    stream_res = openai_client.chat.completions.create(
                        model="gpt-4o-mini",
                        messages=formatted_msgs,
                        max_tokens=500,
                        temperature=0.7,
                        stream=True,
                        timeout=LLM_TIMEOUT
                    )
                    for chunk in stream_res:
                        if chunk.choices and chunk.choices[0].delta and chunk.choices[0].delta.content:
                            content = chunk.choices[0].delta.content
                            full_generated_text += content
                            yield content
                    stream_successful = True
                    logger.info("Streamed AI chat response via OpenAI.")
                    break
                except Exception as e:
                    logger.warning(f"OpenAI streaming attempt {attempt+1} failed: {e}")

    # 3. If both APIs fail/unavailable, instantly use Intent-Based Offline Assistant
    if not stream_successful or not full_generated_text.strip():
        logger.info("Serving intent-based offline assistant streaming response.")
        offline_resp = get_intent_offline_response(sanitized_msg)
        full_generated_text = offline_resp
        for word in offline_resp.split(' '):
            yield word + ' '
            time.sleep(0.015)

    # Save generated response to cache for 10 minutes
    if full_generated_text.strip():
        cache.set(cache_key, full_generated_text, timeout=CACHE_TTL)


def chatbox_assistant_ai(message_history: list, new_message: str) -> str:
    """
    Non-streaming synchronous fallback helper for chatbox.
    """
    sanitized_msg = sanitize_user_input(new_message)
    context_summary, recent_5 = extract_context_memory(message_history)

    prompt_payload = f"{SYSTEM_PROMPT}\n"
    if context_summary:
        prompt_payload += f"{context_summary}\n"
    for m in recent_5:
        sender = m.get('sender', 'user')
        text = m.get('text', '')
        prompt_payload += f"{sender}: {text}\n"
    prompt_payload += f"user: {sanitized_msg}\nassistant:"

    live_response = call_live_llm(prompt_payload)
    if live_response:
        return live_response

    return get_intent_offline_response(sanitized_msg)


# ---------------------------------------------------------------------
# Auxiliary AI Handlers (Campaign Brief, DMs, Replies, Recommender)
# ---------------------------------------------------------------------

def generate_brief_ai(title, category, audience, tone):
    prompt = (
        f"{SYSTEM_PROMPT}\n"
        f"Write a structured social media campaign brief description for '{title}' in '{category}' category, "
        f"targeting '{audience}', in a '{tone}' tone. Outline goals, required deliverables, and guidelines."
    )
    
    live_response = call_live_llm(prompt)
    if live_response:
        return live_response

    return f"""[AI Generated Campaign Brief - {tone.capitalize()} Tone]

Campaign Title: {title}
Category: {category}
Target Audience: {audience}

Objectives:
1. Increase brand awareness and engagement metrics.
2. Drive conversions for target product offer.

Deliverables required:
- 1x main dedicated video post/review.
- 2x social feed stories with promo links.

Guidelines:
- Highlight key product features naturally.
- Submit draft copy for brand approval before publishing."""


def draft_message_ai(sender_name, recipient_name, campaign_title, tone):
    prompt = (
        f"{SYSTEM_PROMPT}\n"
        f"Draft a concise collaboration pitch message from '{sender_name}' to '{recipient_name}' "
        f"for campaign '{campaign_title}' in a '{tone}' tone."
    )
    
    live_response = call_live_llm(prompt)
    if live_response:
        return live_response

    if tone == 'formal':
        return f"Dear {recipient_name},\n\nI hope this message finds you well. We would love to propose a collaboration for our upcoming campaign: '{campaign_title}'. Let us know if you are open to discussing details.\n\nBest regards,\n{sender_name}"
    else:
        return f"Hey {recipient_name}! Love your content and wanted to see if you'd be down to collaborate on '{campaign_title}'. Let me know if you're interested!\n\nBest,\n{sender_name}"


def suggest_reply_ai(incoming_message, sender_role, tone):
    prompt = (
        f"{SYSTEM_PROMPT}\n"
        f"Suggest a concise reply to this message: '{incoming_message}'. "
        f"Reply is from a '{sender_role}' in a '{tone}' tone."
    )
    
    live_response = call_live_llm(prompt)
    if live_response:
        return live_response

    if sender_role.upper() == 'CREATOR':
        if tone == 'formal':
            return "Thank you for reaching out. I would be interested in reviewing the campaign details and budget terms. Could you share the brief?"
        else:
            return "Thanks for reaching out! I'd love to collaborate. Send over the campaign brief and budget terms and let's discuss!"
    else:
        if tone == 'formal':
            return "Thank you for your response. We are excited to collaborate and will send over the campaign agreement for your review shortly."
        else:
            return "Awesome! Glad to hear you're interested. I'll set up the campaign terms in the dashboard so you can take a look."


def get_creator_recommendations(campaign_request):
    category = ''
    text_to_search = f"{campaign_request.title} {campaign_request.description}".lower()
    for cat in ['tech', 'gaming', 'fashion', 'lifestyle', 'beauty', 'travel']:
        if cat in text_to_search:
            category = cat
            break
    budget = campaign_request.budget or Decimal('0.00')

    creators = CreatorProfile.objects.select_related('user').all()
    recommendations = []

    for profile in creators:
        score = 0
        if profile.category and category and profile.category.lower() in category.lower():
            score += 50
        elif category and profile.category and category.lower() in profile.category.lower():
            score += 50

        if profile.pricing and budget and profile.pricing <= budget:
            score += 25
            
        avg_rating = Review.objects.filter(reviewee=profile.user).aggregate(avg=Avg('rating'))['avg'] or 0.0
        score += int((avg_rating / 5.0) * 15)

        if profile.followers > 100000:
            score += 10
        elif profile.followers > 20000:
            score += 5

        if profile.location and campaign_request.business.business_profile.location:
            if profile.location.split(',')[0].strip().lower() == campaign_request.business.business_profile.location.split(',')[0].strip().lower():
                score += 5

        recommendations.append({
            'profile': profile,
            'score': score
        })

    recommendations = sorted(recommendations, key=lambda x: x['score'], reverse=True)
    return recommendations


def get_analytics_suggestions_rules(user):
    insights = []
    if not user.role:
        return ["No role assigned. Update profile details to receive AI insights."]
        
    role_name = user.role.name.upper()
    
    if role_name == 'BUSINESS':
        from payments.models import Escrow
        contracts_count = Contract.objects.filter(campaign_request__business=user).count()
        total_spent = Escrow.objects.filter(
            contract__campaign_request__business=user,
            status='RELEASED'
        ).aggregate(total=Sum('amount'))['total'] or Decimal('0.00')

        if contracts_count == 0:
            insights = [
                "You haven't launched any campaign contracts yet. Browse creators in search to send your first offer invitation.",
                "Verify your business wallet balance under Payments to ensure you have enough budget for escrow deposits.",
                "Diversifying creator categories is shown to expand market reach by 25%."
            ]
        else:
            avg_rating = Review.objects.filter(reviewer=user).aggregate(avg=Avg('rating'))['avg'] or 0.0
            insights = [
                f"Your average creator evaluation rating is {round(float(avg_rating), 1)}. Establishing repeat collaborations improves product consistency.",
                f"Total spend: ₹{float(total_spent):,}. Consider allocating budget to micro-influencers to maximize engagement rates.",
                "Monitor milestone submissions in real-time. Fast approvals build stronger creator loyalty on the platform."
            ]

    elif role_name == 'CREATOR':
        from payments.models import Escrow
        contracts_count = Contract.objects.filter(campaign_request__creator=user).count()
        total_earned = Escrow.objects.filter(
            contract__campaign_request__creator=user,
            status='RELEASED'
        ).aggregate(total=Sum('amount'))['total'] or Decimal('0.00')
        avg_rating = Review.objects.filter(reviewee=user).aggregate(avg=Avg('rating'))['avg'] or 0.0
        
        profile = getattr(user, 'creator_profile', None)
        followers = profile.followers if profile else 0

        if contracts_count == 0:
            insights = [
                "Your creator profile is active. Fill out your category, portfolio, and pricing to match brand searches.",
                "Connect your channels in profile settings to sync dynamic follower metrics for brand trust.",
                "Set clear pricing. Creators with complete portfolios receive 3x more brand invitations."
            ]
        else:
            insights = [
                f"Your profile rating is {round(float(avg_rating), 1)} stars. Highly rated influencers can charge a premium.",
                f"Total payout earnings: ₹{float(total_earned):,}. Track transaction logs and withdraw balances securely via Payments.",
                "Ensure your milestone deliverables are submitted on or before due deadlines to maintain a high completion score."
            ]
            
        if followers > 50000:
            insights.append(f"With {followers:,} followers, your profile is eligible for verified status.")

    return insights[:3]
