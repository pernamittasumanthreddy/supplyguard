"""URL routing for authentication and user accounts."""

from django.urls import path

from accounts.views import (
    AdminUserListView,
    AdminUserRoleUpdateView,
    ForgotPasswordView,
    LoginView,
    LogoutView,
    ProfileView,
    RefreshView,
    RegisterView,
    ResetPasswordView,
)

urlpatterns = [
    path("register/", RegisterView.as_view(), name="auth-register"),
    path("login/", LoginView.as_view(), name="auth-login"),
    path("logout/", LogoutView.as_view(), name="auth-logout"),
    path("refresh/", RefreshView.as_view(), name="auth-refresh"),
    path("profile/", ProfileView.as_view(), name="auth-profile"),
    path("forgot-password/", ForgotPasswordView.as_view(), name="auth-forgot-password"),
    path("reset-password/", ResetPasswordView.as_view(), name="auth-reset-password"),
    path("users/", AdminUserListView.as_view(), name="admin-users-list"),
    path("users/<int:pk>/role/", AdminUserRoleUpdateView.as_view(), name="admin-users-role"),
]
