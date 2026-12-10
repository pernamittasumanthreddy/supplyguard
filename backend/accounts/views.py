"""Authentication, profile, password reset, and RBAC user administration views."""

from __future__ import annotations

import secrets
from datetime import timedelta

from django.conf import settings
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenRefreshView

from accounts.models import User, UserProfile
from accounts.serializers import (
    AdminUserRoleUpdateSerializer,
    ForgotPasswordSerializer,
    LoginSerializer,
    ProfileUpdateSerializer,
    RegisterSerializer,
    ResetPasswordSerializer,
    UserSerializer,
)
from common.audit import log_audit_event
from common.permissions import IsAdminRole


def _issue_tokens(user: User) -> dict[str, str]:
    refresh = RefreshToken.for_user(user)
    return {
        "access": str(refresh.access_token),
        "refresh": str(refresh),
    }


class RegisterView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        tokens = _issue_tokens(user)
        log_audit_event(user=user, action="create", entity_type="User", entity_id=user.id, request=request)
        return Response(
            {
                "user": UserSerializer(user).data,
                "tokens": tokens,
            },
            status=status.HTTP_201_CREATED,
        )


class LoginView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]
        UserProfile.objects.get_or_create(user=user)
        user.last_login = timezone.now()
        user.save(update_fields=["last_login"])
        tokens = _issue_tokens(user)
        log_audit_event(user=user, action="login", entity_type="User", entity_id=user.id, request=request)
        return Response(
            {
                "user": UserSerializer(user).data,
                "tokens": tokens,
            },
            status=status.HTTP_200_OK,
        )


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        refresh_token = request.data.get("refresh")
        if refresh_token:
            try:
                token = RefreshToken(refresh_token)
                token.blacklist()
            except Exception:
                pass
        log_audit_event(user=request.user, action="logout", entity_type="User", entity_id=request.user.id, request=request)
        return Response({"detail": "Logged out successfully."}, status=status.HTTP_200_OK)


class RefreshView(TokenRefreshView):
    permission_classes = [AllowAny]


class ProfileView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        UserProfile.objects.get_or_create(user=request.user)
        return Response(UserSerializer(request.user).data)

    def patch(self, request):
        serializer = ProfileUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        user = request.user
        profile, _ = UserProfile.objects.get_or_create(user=user)
        for field in ("first_name", "last_name"):
            if field in data:
                setattr(user, field, data[field])
        user.save()

        for field in ("department", "organization", "job_title", "phone"):
            if field in data:
                setattr(profile, field, data[field])
        profile.save()

        log_audit_event(user=user, action="update", entity_type="UserProfile", entity_id=profile.id, request=request)
        return Response(UserSerializer(user).data)


class ForgotPasswordView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def post(self, request):
        serializer = ForgotPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data["email"].lower()
        user = User.objects.filter(email__iexact=email).first()
        response_payload = {
            "detail": "If an account exists for that email, a password reset token has been generated."
        }
        if user:
            profile, _ = UserProfile.objects.get_or_create(user=user)
            token = secrets.token_urlsafe(32)
            profile.reset_token = token
            profile.reset_token_expires_at = timezone.now() + timedelta(minutes=30)
            profile.save(update_fields=["reset_token", "reset_token_expires_at"])
            log_audit_event(user=user, action="password_reset", entity_type="User", entity_id=user.id, details={"stage": "requested"}, request=request)
            if settings.DEBUG:
                response_payload["reset_token"] = token
        return Response(response_payload, status=status.HTTP_200_OK)


class ResetPasswordView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def post(self, request):
        serializer = ResetPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        token = serializer.validated_data["token"]
        new_password = serializer.validated_data["new_password"]

        profile = UserProfile.objects.filter(
            reset_token=token,
            reset_token_expires_at__gt=timezone.now(),
        ).select_related("user").first()
        if not profile:
            return Response({"detail": "Invalid or expired reset token."}, status=status.HTTP_400_BAD_REQUEST)

        user = profile.user
        user.set_password(new_password)
        user.save()
        profile.reset_token = ""
        profile.reset_token_expires_at = None
        profile.save(update_fields=["reset_token", "reset_token_expires_at"])
        log_audit_event(user=user, action="password_reset", entity_type="User", entity_id=user.id, details={"stage": "completed"}, request=request)
        return Response({"detail": "Password has been reset successfully."}, status=status.HTTP_200_OK)


class AdminUserListView(generics.ListAPIView):
    permission_classes = [IsAdminRole]
    serializer_class = UserSerializer
    queryset = User.objects.select_related("profile").order_by("id")


class AdminUserRoleUpdateView(APIView):
    permission_classes = [IsAdminRole]

    def patch(self, request, pk: int):
        target = User.objects.filter(pk=pk).first()
        if not target:
            return Response({"detail": "User not found."}, status=status.HTTP_404_NOT_FOUND)
        serializer = AdminUserRoleUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        profile, _ = UserProfile.objects.get_or_create(user=target)
        profile.role = serializer.validated_data["role"]
        profile.save(update_fields=["role"])
        if "is_active" in serializer.validated_data:
            target.is_active = serializer.validated_data["is_active"]
            target.save(update_fields=["is_active"])

        log_audit_event(
            user=request.user,
            action="update",
            entity_type="UserRole",
            entity_id=target.id,
            details={"role": profile.role, "is_active": target.is_active},
            request=request,
        )
        return Response(UserSerializer(target).data)
