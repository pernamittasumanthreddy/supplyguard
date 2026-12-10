from django.test import TestCase

from accounts.models import User, UserProfile


class AccountsModelTests(TestCase):
    def test_user_profile_default_role(self):
        user = User.objects.create_user(username="ops1", email="ops1@supplyguard.io", password="StrongPassword!123")
        profile = UserProfile.objects.create(user=user)
        self.assertEqual(profile.role, UserProfile.ROLE_ANALYST)
        self.assertIn("ops1", str(user))
