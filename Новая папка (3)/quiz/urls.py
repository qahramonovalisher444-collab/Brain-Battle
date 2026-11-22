from rest_framework.routers import DefaultRouter
from django.urls import path
from .views import SchoolViewSet, TestViewSet, AttemptViewSet, TeamViewSet, CertificateViewSet, register, profile

router = DefaultRouter()
router.register('schools', SchoolViewSet)
router.register('tests', TestViewSet, basename='tests')
router.register('attempts', AttemptViewSet)
router.register('teams', TeamViewSet)
router.register('certificates', CertificateViewSet)
urlpatterns = router.urls + [path('register/', register), path('profile/', profile)]
