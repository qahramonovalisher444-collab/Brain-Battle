from rest_framework import status, viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.authtoken.models import Token
from django.contrib.auth.models import User
from django.utils.crypto import get_random_string
from .models import School, Test, TestAttempt, Team, Certificate
from .serializers import SchoolSerializer, TestSerializer, TestDetailSerializer, AttemptSerializer, TeamSerializer, CertificateSerializer, RegisterSerializer

class SchoolViewSet(viewsets.ModelViewSet):
    queryset = School.objects.all()
    serializer_class = SchoolSerializer

class TestViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Test.objects.filter(published=True).prefetch_related('questions')

    def get_serializer_class(self):
        return TestDetailSerializer if self.action == 'retrieve' else TestSerializer

    def get_queryset(self):
        queryset = super().get_queryset()
        grade = self.request.query_params.get('grade')
        subject = self.request.query_params.get('subject')
        if grade and grade.isdigit():
            queryset = queryset.filter(grade=int(grade))
        if subject:
            queryset = queryset.filter(subject=subject)
        return queryset

class AttemptViewSet(viewsets.ModelViewSet):
    queryset = TestAttempt.objects.all()
    serializer_class = AttemptSerializer

    def create(self, request, *args, **kwargs):
        test_id = request.data.get('test')
        answers = request.data.get('answers', {})
        student_name = request.data.get('student_name', 'Anonim o‘quvchi')
        try:
            test = Test.objects.prefetch_related('questions').get(pk=test_id)
        except Test.DoesNotExist:
            return Response({'detail': 'Test topilmadi.'}, status=status.HTTP_404_NOT_FOUND)
        question_map = {str(q.id): q for q in test.questions.all()}
        score = sum(q.points for qid, answer in answers.items() if qid in question_map and answer == question_map[qid].correct_option)
        attempt = TestAttempt.objects.create(test=test, student_name=student_name, score=score, total=sum(q.points for q in question_map.values()))
        if request.user.is_authenticated and score >= max(1, attempt.total * 0.6):
            Certificate.objects.create(student=request.user, test=test, score=score, code=f'BB-{get_random_string(10).upper()}')
        return Response(AttemptSerializer(attempt).data, status=status.HTTP_201_CREATED)

class TeamViewSet(viewsets.ModelViewSet):
    queryset = Team.objects.all()
    serializer_class = TeamSerializer
    permission_classes = [IsAuthenticated]

    def perform_create(self, serializer):
        serializer.save(captain=self.request.user if self.request.user.is_authenticated else User.objects.first())

class CertificateViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Certificate.objects.all()
    serializer_class = CertificateSerializer

@api_view(['POST'])
@permission_classes([AllowAny])
def register(request):
    serializer = RegisterSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    user = serializer.save()
    token, _ = Token.objects.get_or_create(user=user)
    return Response({'token': token.key, 'user': {'id': user.id, 'username': user.username, 'first_name': user.first_name}} , status=status.HTTP_201_CREATED)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def profile(request):
    return Response({'id': request.user.id, 'username': request.user.username, 'first_name': request.user.first_name, 'last_name': request.user.last_name})
