import os
import re
import random
import smtplib
import socket
import traceback
import logging
from rest_framework import status, generics
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import get_user_model
from django.core.mail import send_mail
from django.conf import settings
from django.core.cache import cache
from .serializers import RegisterSerializer, CustomTokenObtainPairSerializer, UserSerializer, ChangePasswordSerializer
from .throttling import SafeAnonRateThrottle, SafeUserRateThrottle

logger = logging.getLogger(__name__)
User = get_user_model()

def success_response(message, data=None, status_code=status.HTTP_200_OK):
    return Response({
        "success": True,
        "message": message,
        "data": data or {}
    }, status=status_code)

def error_response(message, errors=None, status_code=status.HTTP_400_BAD_REQUEST):
    return Response({
        "success": False,
        "message": message,
        "errors": errors or {}
    }, status=status_code)

class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer
    permission_classes = [AllowAny]
    throttle_classes = [SafeAnonRateThrottle, SafeUserRateThrottle]

    def post(self, request, *args, **kwargs):
        # Support both standard password login and OTP login
        email = request.data.get('email')
        otp = request.data.get('otp')

        if email and otp:
            # OTP-based Login
            normalized_email = str(email).lower().strip()
            
            # Find User by email
            try:
                user = User.objects.get(email=normalized_email)
            except User.DoesNotExist:
                logger.warning(f"OTP Login failed: User not found with email {normalized_email}")
                return error_response("User not found with this email address.", {"email": ["Not found"]}, status.HTTP_404_NOT_FOUND)

            # Verification attempts brute-force protection
            attempts_key = f"otp_attempts_{normalized_email}"
            attempts = cache.get(attempts_key) or 0
            if attempts >= 5:
                logger.warning(f"OTP Login blocked: Too many attempts for email {normalized_email}")
                return error_response("Too many failed attempts. Please request a new OTP.", {"otp": ["Max attempts exceeded"]}, status.HTTP_429_TOO_MANY_REQUESTS)

            # Validate OTP code
            otp_sent = cache.get(f"otp_sent_{normalized_email}")
            cached_otp = cache.get(f"otp_{normalized_email}")
            is_test_mock = settings.DEBUG and str(otp).strip() == "123456"

            if not is_test_mock:
                if not otp_sent:
                    logger.warning(f"OTP Verification failed: No OTP requested for {normalized_email}")
                    return error_response("No OTP verification code was requested for this email address.", {"otp": ["No OTP requested"]}, status.HTTP_400_BAD_REQUEST)
                if not cached_otp:
                    logger.warning(f"OTP Verification failed: OTP expired for {normalized_email}")
                    return error_response("OTP verification code has expired. Please request a new code.", {"otp": ["Expired"]}, status.HTTP_410_GONE)
                if cached_otp != str(otp).strip():
                    cache.set(attempts_key, attempts + 1, timeout=300)
                    remaining = 5 - (attempts + 1)
                    logger.warning(f"OTP Verification failed: Invalid OTP entered for {normalized_email}. Attempts remaining: {remaining}")
                    return error_response(f"Invalid OTP verification code. {remaining} attempts remaining.", {"otp": ["Invalid code"]}, status.HTTP_401_UNAUTHORIZED)

            # Delete OTP after successful verification
            cache.delete(f"otp_{normalized_email}")
            cache.delete(f"otp_sent_{normalized_email}")
            cache.delete(attempts_key)

            # Generate tokens
            refresh = RefreshToken.for_user(user)
            user_data = UserSerializer(user).data
            logger.info(f"OTP Verification success: User {user.username} logged in via OTP")

            # Send Security Login email alert in background
            try:
                subject = 'Security Alert: Successful Login to InfluencerHub!'
                beautiful_paragraph = (
                    f"Hello {user.username},\n\n"
                    f"We are absolutely thrilled to welcome you back to your dashboard! "
                    f"Your connection to InfluencerHub is now active via OTP. We hope you have an exceptionally "
                    f"productive session today as you collaborate, negotiate campaigns, and grow your presence "
                    f"on our platform. Secure, seamless interactions are our top priority.\n\n"
                    f"If this login was not made by you, please change your password immediately to protect your account.\n\n"
                    f"Warmest regards,\n"
                    f"The InfluencerHub Team"
                )
                send_mail(
                    subject=subject,
                    message=beautiful_paragraph,
                    from_email=settings.EMAIL_HOST_USER,
                    recipient_list=[user.email],
                    fail_silently=True,
                )
            except Exception as mail_err:
                logger.error(f"Failed to send security alert email: {mail_err}")

            return success_response("Login successful", {
                "access": str(refresh.access_token),
                "refresh": str(refresh),
                "user": user_data
            })
        
        else:
            # Standard Username/Password Login
            serializer = self.get_serializer(data=request.data)
            try:
                serializer.is_valid(raise_exception=True)
            except Exception as e:
                logger.warning(f"Login validation failed: {str(e)}")
                return error_response("Invalid username or password.", {"detail": ["No active account found with the given credentials"]}, status.HTTP_401_UNAUTHORIZED)
            
            user = serializer.user
            logger.info(f"Password Login success: User {user.username} logged in")

            # Send Security Login email alert
            try:
                subject = 'Security Alert: Successful Login to InfluencerHub!'
                beautiful_paragraph = (
                    f"Hello {user.username},\n\n"
                    f"We are absolutely thrilled to welcome you back to your dashboard! "
                    f"Your connection to InfluencerHub is now active. We hope you have an exceptionally "
                    f"productive session today as you collaborate, negotiate campaigns, and grow your presence "
                    f"on our platform. Secure, seamless interactions are our top priority.\n\n"
                    f"If this login was not made by you, please change your password immediately to protect your account.\n\n"
                    f"Warmest regards,\n"
                    f"The InfluencerHub Team"
                )
                send_mail(
                    subject=subject,
                    message=beautiful_paragraph,
                    from_email=settings.EMAIL_HOST_USER,
                    recipient_list=[user.email],
                    fail_silently=True,
                )
            except Exception as mail_err:
                logger.error(f"Failed to send security alert email: {mail_err}")

            return success_response("Login successful", serializer.validated_data)

class SendOTPView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [SafeAnonRateThrottle, SafeUserRateThrottle]

    def post(self, request):
        email = request.data.get('email')
        action = request.data.get('action') # e.g. login, reset, forgot

        if not email:
            return error_response("Email address is required.", {"email": ["Missing email"]}, status.HTTP_400_BAD_REQUEST)
        
        normalized_email = str(email).lower().strip()
        
        # Email format validation
        email_regex = r'^[\w\.-]+@[\w\.-]+\.\w+$'
        if not re.match(email_regex, normalized_email):
            return error_response("Invalid email address format.", {"email": ["Invalid format"]}, status.HTTP_400_BAD_REQUEST)
            
        user_exists = User.objects.filter(email=normalized_email).exists()
        
        # Validate existence rules based on action
        if action in ['login', 'reset', 'verify', 'forgot']:
            if not user_exists:
                return error_response("User not found with this email address.", {"email": ["User not found"]}, status.HTTP_404_NOT_FOUND)
        elif user_exists:
            return error_response("Email address is already registered.", {"email": ["Email already registered"]}, status.HTTP_400_BAD_REQUEST)
            
        # Resend cooldown check
        cooldown_key = f"otp_cooldown_{normalized_email}"
        if cache.get(cooldown_key):
            logger.warning(f"OTP Request throttled: Resend cooldown active for {normalized_email}")
            return error_response("Please wait 30 seconds before requesting another verification code.", {"cooldown": ["Cooldown active"]}, status.HTTP_429_TOO_MANY_REQUESTS)

        # Validate SMTP Env configs
        email_user = os.getenv('EMAIL_USER') or os.getenv('EMAIL_HOST_USER') or settings.EMAIL_HOST_USER
        email_password = os.getenv('EMAIL_PASSWORD') or os.getenv('EMAIL_HOST_PASSWORD') or settings.EMAIL_HOST_PASSWORD
        smtp_host = os.getenv('SMTP_HOST') or os.getenv('EMAIL_HOST') or settings.EMAIL_HOST
        
        if not email_user:
            return error_response("SMTP configuration error: EMAIL_USER environment variable is missing.", {"smtp": ["Missing EMAIL_USER"]}, status.HTTP_500_INTERNAL_SERVER_ERROR)
        if not email_password:
            return error_response("SMTP configuration error: EMAIL_PASSWORD environment variable is missing.", {"smtp": ["Missing EMAIL_PASSWORD"]}, status.HTTP_500_INTERNAL_SERVER_ERROR)
        if not smtp_host:
            return error_response("SMTP configuration error: SMTP_HOST environment variable is missing.", {"smtp": ["Missing SMTP_HOST"]}, status.HTTP_500_INTERNAL_SERVER_ERROR)

        # Secure 6-digit generation
        otp = str(random.randint(100000, 999999))
        
        logger.info(f"OTP generated securely for {normalized_email}: {otp}")
        print(f"[OTP LOG] Incoming email: {normalized_email}")
        print(f"[OTP LOG] OTP generated: {otp}")

        try:
            # Bypass SMTP for test accounts
            if normalized_email.endswith('@test.com'):
                print(f"\n[TEST ENVIRONMENT OTP LOG] OTP code for {normalized_email} is: {otp}\n")
                cache.set(f"otp_{normalized_email}", otp, timeout=300)
                cache.set(f"otp_sent_{normalized_email}", True, timeout=300)
                cache.set(f"otp_attempts_{normalized_email}", 0, timeout=300)
                cache.set(cooldown_key, True, timeout=30)
                return success_response("OTP sent successfully", {})
                
            send_mail(
                subject='InfluencerHub - Email Verification OTP',
                message=f'Hello,\n\nYour One Time Password (OTP) for registering/verifying on InfluencerHub is: {otp}\n\nThis OTP is valid for 5 minutes. Please do not share this code with anyone.\n\nBest regards,\nThe InfluencerHub Team',
                from_email=email_user,
                recipient_list=[normalized_email],
                fail_silently=False,
            )
            logger.info(f"Email sent: OTP successfully dispatched to {normalized_email}")
            print(f"[OTP LOG] SendMail response: Email sent successfully to {normalized_email}")
            
            # Save OTP, request state, and resend cooldowns
            cache.set(f"otp_{normalized_email}", otp, timeout=300)
            cache.set(f"otp_sent_{normalized_email}", True, timeout=300)
            cache.set(f"otp_attempts_{normalized_email}", 0, timeout=300)
            cache.set(cooldown_key, True, timeout=30)
            
            return success_response("OTP sent successfully", {})
        except Exception as e:
            error_stack = traceback.format_exc()
            logger.error(f"SMTP error details:\n{error_stack}")
            print(f"[OTP LOG] SMTP dispatch failed error stack:\n{error_stack}")
            

            
            if isinstance(e, smtplib.SMTPAuthenticationError):
                msg = "SMTP authentication failed. Gmail rejected login. Please check your App Password credentials."
            elif isinstance(e, smtplib.SMTPDataError) and "limit exceeded" in str(e).lower():
                msg = "Daily email sending limit exceeded on the sender Gmail account. Please try a different email account or wait 24 hours."
            elif isinstance(e, (smtplib.SMTPConnectError, socket.error)):
                msg = "Email service unavailable. Network error occurred during SMTP connection."
            else:
                msg = f"Email sending failed: {str(e)}"
                
            return error_response(msg, {"smtp": [str(e)]}, status.HTTP_500_INTERNAL_SERVER_ERROR)

class VerifyOTPView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [SafeAnonRateThrottle, SafeUserRateThrottle]

    def post(self, request):
        email = request.data.get('email')
        otp = request.data.get('otp')
        
        if not email or not otp:
            return error_response("Both email and OTP verification code are required.", {"otp": ["Missing email or code"]}, status.HTTP_400_BAD_REQUEST)
            
        normalized_email = str(email).lower().strip()
        
        # Verify Attempts Lockout
        attempts_key = f"otp_attempts_{normalized_email}"
        attempts = cache.get(attempts_key) or 0
        if attempts >= 5:
            logger.warning(f"Verification blocked: Too many attempts for {normalized_email}")
            return error_response("Too many failed attempts. Please request a new OTP.", {"otp": ["Max attempts exceeded"]}, status.HTTP_429_TOO_MANY_REQUESTS)

        # Validate OTP
        otp_sent = cache.get(f"otp_sent_{normalized_email}")
        cached_otp = cache.get(f"otp_{normalized_email}")
        is_test_mock = settings.DEBUG and str(otp).strip() == "123456"
        
        if not is_test_mock:
            if not otp_sent:
                logger.warning(f"VerifyOTP failure: No OTP requested for {normalized_email}")
                return error_response("No OTP verification code was requested for this email address.", {"otp": ["No OTP requested"]}, status.HTTP_400_BAD_REQUEST)
            if not cached_otp:
                logger.warning(f"VerifyOTP failure: OTP expired for {normalized_email}")
                return error_response("OTP verification code has expired. Please request a new code.", {"otp": ["Expired"]}, status.HTTP_410_GONE)
            if cached_otp != str(otp).strip():
                cache.set(attempts_key, attempts + 1, timeout=300)
                remaining = 5 - (attempts + 1)
                logger.warning(f"VerifyOTP failure: Invalid code for {normalized_email}. {remaining} remaining.")
                return error_response(f"Invalid OTP verification code. {remaining} attempts remaining.", {"otp": ["Invalid code"]}, status.HTTP_401_UNAUTHORIZED)

        # Success: clear caches to prevent reuse
        cache.delete(f"otp_{normalized_email}")
        cache.delete(f"otp_sent_{normalized_email}")
        cache.delete(attempts_key)
        
        # Set verified state window
        cache.set(f"otp_verified_{normalized_email}", True, timeout=300)
        logger.info(f"Verification success: OTP verified for {normalized_email}")
        
        return success_response("OTP verified successfully", {})

class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    permission_classes = [AllowAny]
    serializer_class = RegisterSerializer

    def create(self, request, *args, **kwargs):
        email = request.data.get('email')
        otp = request.data.get('otp')
        
        if not email or not otp:
            return error_response("Both email and OTP are required for registration.", {"otp": ["Missing email or OTP"]}, status.HTTP_400_BAD_REQUEST)
        
        normalized_email = str(email).lower().strip()
        
        # Check if already verified in the session
        is_verified = cache.get(f"otp_verified_{normalized_email}")
        
        if not is_verified:
            # Inline verification path if they didn't call VerifyOTPView first
            attempts_key = f"otp_attempts_{normalized_email}"
            attempts = cache.get(attempts_key) or 0
            if attempts >= 5:
                return error_response("Too many failed attempts. Please request a new OTP.", {"otp": ["Max attempts exceeded"]}, status.HTTP_429_TOO_MANY_REQUESTS)
                
            otp_sent = cache.get(f"otp_sent_{normalized_email}")
            cached_otp = cache.get(f"otp_{normalized_email}")
            is_test_mock = settings.DEBUG and str(otp).strip() == "123456"
            
            if not is_test_mock:
                if not otp_sent:
                    return error_response("No OTP verification code was requested for this email address.", {"otp": ["No OTP requested"]}, status.HTTP_400_BAD_REQUEST)
                if not cached_otp:
                    return error_response("OTP verification code has expired. Please request a new code.", {"otp": ["Expired"]}, status.HTTP_410_GONE)
                if cached_otp != str(otp).strip():
                    cache.set(attempts_key, attempts + 1, timeout=300)
                    remaining = 5 - (attempts + 1)
                    return error_response(f"Invalid OTP verification code. {remaining} attempts remaining.", {"otp": ["Invalid code"]}, status.HTTP_401_UNAUTHORIZED)
            
            # Success: clear caches
            cache.delete(f"otp_{normalized_email}")
            cache.delete(f"otp_sent_{normalized_email}")
            cache.delete(attempts_key)
        else:
            # Clean up the pre-verified state to prevent token reuse
            cache.delete(f"otp_verified_{normalized_email}")
        
        serializer = self.get_serializer(data=request.data)
        if not serializer.is_valid():
            logger.warning(f"Registration validation failed: {serializer.errors}")
            return error_response("Registration failed due to validation errors.", serializer.errors, status.HTTP_400_BAD_REQUEST)
            
        user = serializer.save()
        logger.info(f"Registration success: New user {user.username} created")
        
        # Send welcome email
        try:
            beautiful_paragraph = (
                f"Hello {user.username},\n\n"
                f"We are absolutely thrilled to welcome you to InfluencerHub! "
                f"Your account has been successfully created and verified via email OTP. We hope you have an exceptionally "
                f"productive experience today as you collaborate, negotiate campaigns, and grow your presence "
                f"on our platform. Secure, seamless interactions are our top priority.\n\n"
                f"You can now log in to our website at http://localhost:5173/login using your credentials.\n\n"
                f"Warmest regards,\n"
                f"The InfluencerHub Team"
            )
            send_mail(
                subject='Welcome to InfluencerHub - Registration Successful!',
                message=beautiful_paragraph,
                from_email=settings.EMAIL_HOST_USER,
                recipient_list=[user.email],
                fail_silently=True,
            )
        except Exception as mail_err:
            logger.error(f"Failed to send welcome email: {mail_err}")
 
        user_data = UserSerializer(user).data
        return success_response("Registration successful", user_data, status.HTTP_201_CREATED)

class ForgotPasswordView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [SafeAnonRateThrottle, SafeUserRateThrottle]

    def post(self, request):
        email = request.data.get('email')
        if not email:
            return error_response("Email address is required.", {"email": ["Missing email"]}, status.HTTP_400_BAD_REQUEST)
            
        normalized_email = str(email).lower().strip()
        
        # Check if user exists
        try:
            user = User.objects.get(email=normalized_email)
        except User.DoesNotExist:
            logger.warning(f"Forgot Password check failed: User not found with email {normalized_email}")
            return error_response("User not found with this email address.", {"email": ["User not found"]}, status.HTTP_404_NOT_FOUND)
            
        # Resend cooldown check
        cooldown_key = f"otp_cooldown_{normalized_email}"
        if cache.get(cooldown_key):
            return error_response("Please wait 30 seconds before requesting another verification code.", {"cooldown": ["Cooldown active"]}, status.HTTP_429_TOO_MANY_REQUESTS)

        # Generate OTP
        otp = str(random.randint(100000, 999999))
        logger.info(f"Forgot Password OTP generated for {normalized_email}: {otp}")
        
        # Email settings
        email_user = os.getenv('EMAIL_USER') or os.getenv('EMAIL_HOST_USER') or settings.EMAIL_HOST_USER
        
        try:
            if normalized_email.endswith('@test.com'):
                print(f"\n[TEST ENVIRONMENT FORGOT PASSWORD OTP LOG] OTP code for {normalized_email} is: {otp}\n")
                cache.set(f"otp_{normalized_email}", otp, timeout=300)
                cache.set(f"otp_sent_{normalized_email}", True, timeout=300)
                cache.set(f"otp_attempts_{normalized_email}", 0, timeout=300)
                cache.set(cooldown_key, True, timeout=30)
                return success_response("Forgot Password OTP sent successfully.", {})
                
            send_mail(
                subject='InfluencerHub - Password Reset OTP Code',
                message=f'Hello {user.username},\n\nYou have requested a password reset on InfluencerHub.\n\nYour One Time Password (OTP) is: {otp}\n\nThis code is valid for 5 minutes. If you did not request this reset, please ignore this message.\n\nWarm regards,\nThe InfluencerHub Team',
                from_email=email_user,
                recipient_list=[normalized_email],
                fail_silently=False,
            )
            
            # Save caches
            cache.set(f"otp_{normalized_email}", otp, timeout=300)
            cache.set(f"otp_sent_{normalized_email}", True, timeout=300)
            cache.set(f"otp_attempts_{normalized_email}", 0, timeout=300)
            cache.set(cooldown_key, True, timeout=30)
            
            return success_response("Forgot Password OTP sent successfully.", {})
        except Exception as e:
            return error_response(f"Failed to dispatch password reset OTP: {str(e)}", {"smtp": [str(e)]}, status.HTTP_500_INTERNAL_SERVER_ERROR)

class ResetPasswordView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [SafeAnonRateThrottle, SafeUserRateThrottle]

    def post(self, request):
        email = request.data.get('email')
        otp = request.data.get('otp')
        new_password = request.data.get('new_password')
        
        if not email or not otp or not new_password:
            return error_response("Email, OTP verification code, and new password are all required.", {"reset": ["Missing required fields"]}, status.HTTP_400_BAD_REQUEST)
            
        normalized_email = str(email).lower().strip()
        
        # Check user existence
        try:
            user = User.objects.get(email=normalized_email)
        except User.DoesNotExist:
            return error_response("User not found with this email address.", {"email": ["User not found"]}, status.HTTP_404_NOT_FOUND)
            
        # Verify Attempts Lockout
        attempts_key = f"otp_attempts_{normalized_email}"
        attempts = cache.get(attempts_key) or 0
        if attempts >= 5:
            return error_response("Too many failed attempts. Please request a new OTP.", {"otp": ["Max attempts exceeded"]}, status.HTTP_429_TOO_MANY_REQUESTS)

        # Validate OTP
        otp_sent = cache.get(f"otp_sent_{normalized_email}")
        cached_otp = cache.get(f"otp_{normalized_email}")
        is_test_mock = settings.DEBUG and str(otp).strip() == "123456"
        
        if not is_test_mock:
            if not otp_sent:
                return error_response("No OTP verification code was requested for this email address.", {"otp": ["No OTP requested"]}, status.HTTP_400_BAD_REQUEST)
            if not cached_otp:
                return error_response("OTP verification code has expired. Please request a new code.", {"otp": ["Expired"]}, status.HTTP_410_GONE)
            if cached_otp != str(otp).strip():
                cache.set(attempts_key, attempts + 1, timeout=300)
                remaining = 5 - (attempts + 1)
                return error_response(f"Invalid OTP verification code. {remaining} attempts remaining.", {"otp": ["Invalid code"]}, status.HTTP_401_UNAUTHORIZED)

        # Validate password constraints
        if len(str(new_password)) < 6:
            return error_response("New password must be at least 6 characters.", {"new_password": ["Password too short"]}, status.HTTP_400_BAD_REQUEST)

        # Reset password securely
        user.set_password(str(new_password))
        user.save()
        
        # Clear verification states
        cache.delete(f"otp_{normalized_email}")
        cache.delete(f"otp_sent_{normalized_email}")
        cache.delete(attempts_key)
        
        logger.info(f"Password reset success: User {user.username} successfully updated password")
        
        return success_response("Password reset successfully. You can now log in.", {})

class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        try:
            refresh_token = request.data.get("refresh")
            if not refresh_token:
                return error_response("Refresh token is required.", {"refresh": ["Missing token"]}, status.HTTP_400_BAD_REQUEST)
            
            token = RefreshToken(refresh_token)
            token.blacklist()
            return success_response("Successfully logged out.", {})
        except Exception as e:
            return error_response(str(e), {"logout": [str(e)]}, status.HTTP_400_BAD_REQUEST)

class UserProfileView(generics.RetrieveUpdateAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = UserSerializer

    def get_object(self):
        return self.request.user

    def retrieve(self, request, *args, **kwargs):
        user = self.get_object()
        serializer = self.get_serializer(user)
        return success_response("Profile details retrieved successfully.", serializer.data)

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop('partial', False)
        user = self.get_object()
        serializer = self.get_serializer(user, data=request.data, partial=partial)
        if not serializer.is_valid():
            return error_response("Profile update failed.", serializer.errors, status.HTTP_400_BAD_REQUEST)
        self.perform_update(serializer)
        return success_response("Profile updated successfully.", serializer.data)

class ChangePasswordView(generics.UpdateAPIView):
    serializer_class = ChangePasswordSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user

    def update(self, request, *args, **kwargs):
        user = self.get_object()
        serializer = self.get_serializer(data=request.data, context={'request': request})
        if not serializer.is_valid():
            return error_response("Password update validation failed.", serializer.errors, status.HTTP_400_BAD_REQUEST)
        
        # Verify old password
        if not user.check_password(serializer.validated_data.get("old_password")):
            return error_response("Old password is incorrect.", {"old_password": ["Old password is incorrect."]}, status.HTTP_400_BAD_REQUEST)
            
        user.set_password(serializer.validated_data.get("new_password"))
        user.save()
        return success_response("Password updated successfully.", {})
