"""Role-based access control permissions for SupplyGuard."""

from rest_framework.permissions import SAFE_METHODS, BasePermission

ROLE_ADMIN = "admin"
ROLE_MANAGER = "procurement_manager"
ROLE_ANALYST = "supply_chain_analyst"


def get_user_role(user) -> str | None:
    if not user or not user.is_authenticated:
        return None
    if user.is_superuser:
        return ROLE_ADMIN
    profile = getattr(user, "profile", None)
    return getattr(profile, "role", ROLE_ANALYST)


class IsAdminRole(BasePermission):
    """Allow access only to users with Administrator role."""

    def has_permission(self, request, view) -> bool:
        return get_user_role(request.user) == ROLE_ADMIN


class IsManagerOrAdmin(BasePermission):
    """Allow write actions for Procurement Managers and Administrators; read-only for Analysts."""

    def has_permission(self, request, view) -> bool:
        if not request.user or not request.user.is_authenticated:
            return False
        if request.method in SAFE_METHODS:
            return True
        return get_user_role(request.user) in {ROLE_ADMIN, ROLE_MANAGER}


class IsAnalystOrAbove(BasePermission):
    """Allow all authenticated operational roles (Admin, Manager, Analyst)."""

    def has_permission(self, request, view) -> bool:
        return get_user_role(request.user) in {ROLE_ADMIN, ROLE_MANAGER, ROLE_ANALYST}
