from rest_framework.routers import DefaultRouter
from django.urls import path
from .views import SchoolViewSet, TestViewSet, AttemptViewSet, TeamViewSet, CertificateViewSet, register, profile, create_challenge, challenge_detail, join_challenge

router = DefaultRouter()
router.register('schools', SchoolViewSet)
router.register('tests', TestViewSet, basename='tests')
router.register('attempts', AttemptViewSet)
router.register('teams', TeamViewSet, basename='teams')
router.register('certificates', CertificateViewSet, basename='certificates')
urlpatterns = router.urls + [path('register/', register), path('profile/', profile), path('challenges/', create_challenge), path('challenges/<uuid:code>/', challenge_detail), path('challenges/<uuid:code>/join/', join_challenge)]
