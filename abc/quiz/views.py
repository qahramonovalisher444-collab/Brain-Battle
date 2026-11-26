from rest_framework import status, viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.authtoken.models import Token
from django.contrib.auth.models import User
from django.utils.crypto import get_random_string
from django.db import transaction
from django.utils import timezone
from .models import School, Test, TestAttempt, Team, Certificate, Challenge
from .serializers import SchoolSerializer, TestSerializer, TestDetailSerializer, AttemptSerializer, TeamSerializer, CertificateSerializer, RegisterSerializer

class SchoolViewSet(viewsets.ReadOnlyModelViewSet):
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

class AttemptViewSet(viewsets.GenericViewSet):
    queryset = TestAttempt.objects.all()
    serializer_class = AttemptSerializer

    def create(self, request, *args, **kwargs):
        test_id = request.data.get('test')
        answers = request.data.get('answers', {})
        student_name = request.data.get('student_name', 'Anonim o‘quvchi')
        if not isinstance(answers, dict) or not isinstance(student_name, str) or len(student_name) > 120:
            return Response({'detail': 'Javoblar yoki ism noto‘g‘ri.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            test = Test.objects.prefetch_related('questions').get(pk=test_id, published=True)
        except (Test.DoesNotExist, ValueError, TypeError):
            return Response({'detail': 'Test topilmadi.'}, status=status.HTTP_404_NOT_FOUND)
        question_map = {str(q.id): q for q in test.questions.all()}
        score = sum(question_map[qid].points for qid, answer in answers.items() if qid in question_map and answer == question_map[qid].correct_option)
        attempt = TestAttempt.objects.create(test=test, student_name=student_name, score=score, total=sum(q.points for q in question_map.values()))
        if request.user.is_authenticated and score >= max(1, attempt.total * 0.6):
            Certificate.objects.create(student=request.user, test=test, score=score, code=f'BB-{get_random_string(10).upper()}')
        return Response(AttemptSerializer(attempt).data, status=status.HTTP_201_CREATED)

class TeamViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = TeamSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        from django.db.models import Q
        return Team.objects.filter(Q(captain=self.request.user) | Q(members=self.request.user)).distinct()

class CertificateViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = CertificateSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Certificate.objects.filter(student=self.request.user)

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

def challenge_data(challenge, user):
    return {
        'code': str(challenge.code),
        'test': TestSerializer(challenge.test).data,
        'creator': challenge.creator.username,
        'opponent': challenge.opponent.username if challenge.opponent else None,
        'creator_score': challenge.creator_score,
        'opponent_score': challenge.opponent_score,
        'your_score': challenge.creator_score if challenge.creator_id == user.id else challenge.opponent_score,
        'is_participant': user.id in (challenge.creator_id, challenge.opponent_id),
        'started_at': challenge.started_at,
        'remaining_seconds': max(0, int(challenge.test.duration_minutes * 60 - (timezone.now() - challenge.started_at).total_seconds())) if challenge.started_at else None,
    }

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_challenge(request):
    try:
        test = Test.objects.filter(pk=request.data.get('test'), published=True).first()
    except (TypeError, ValueError):
        test = None
    if not test or not test.questions.exists():
        return Response({'detail': 'Savollari mavjud testni tanlang.'}, status=400)
    challenge = Challenge.objects.create(test=test, creator=request.user)
    return Response(challenge_data(challenge, request.user), status=201)

@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def challenge_detail(request, code):
    with transaction.atomic():
        challenge = Challenge.objects.select_for_update().select_related('test', 'creator').filter(code=code).first()
        if not challenge:
            return Response({'detail': 'Taklif topilmadi.'}, status=404)
        if request.user.id != challenge.creator_id and challenge.opponent_id not in (None, request.user.id):
            return Response({'detail': 'Bu bellashuvda allaqachon ikki o‘yinchi bor.'}, status=403)
        if request.method == 'POST':
            if not challenge.started_at:
                return Response({'detail': 'Bellashuv hali boshlanmadi.'}, status=400)
            if (timezone.now() - challenge.started_at).total_seconds() > challenge.test.duration_minutes * 60 + 15:
                return Response({'detail': 'Bellashuv vaqti tugagan.'}, status=400)
            answers = request.data.get('answers')
            if not isinstance(answers, dict):
                return Response({'detail': 'Javoblar noto‘g‘ri formatda.'}, status=400)
            score_field = 'creator_score' if request.user.id == challenge.creator_id else 'opponent_score'
            if getattr(challenge, score_field) is not None:
                return Response({'detail': 'Siz bu bellashuvni yakunlagansiz.'}, status=400)
            if request.user.id != challenge.creator_id and challenge.opponent_id is None:
                challenge.opponent = request.user
            questions = challenge.test.questions.all()
            score = sum(q.points for q in questions if answers.get(str(q.id)) == q.correct_option)
            setattr(challenge, score_field, score)
            challenge.save()
        return Response(challenge_data(challenge, request.user))

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def join_challenge(request, code):
    with transaction.atomic():
        challenge = Challenge.objects.select_for_update().select_related('test', 'creator').filter(code=code).first()
        if not challenge:
            return Response({'detail': 'Taklif topilmadi.'}, status=404)
        if request.user.id == challenge.creator_id:
            return Response(challenge_data(challenge, request.user))
        if challenge.opponent_id and challenge.opponent_id != request.user.id:
            return Response({'detail': 'Bu bellashuvda allaqachon ikki o‘yinchi bor.'}, status=403)
        if not challenge.opponent_id:
            challenge.opponent = request.user
            challenge.started_at = timezone.now()
            challenge.save(update_fields=['opponent', 'started_at'])
        return Response(challenge_data(challenge, request.user))
