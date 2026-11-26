from rest_framework import serializers
from .models import School, Test, Question, TestAttempt, Team, Certificate
from django.contrib.auth.models import User

class SchoolSerializer(serializers.ModelSerializer):
    class Meta:
        model = School
        fields = '__all__'

class QuestionSerializer(serializers.ModelSerializer):
    options = serializers.SerializerMethodField()

    class Meta:
        model = Question
        fields = ['id', 'text', 'options', 'points']

    def get_options(self, obj):
        return {'A': obj.option_a, 'B': obj.option_b, 'C': obj.option_c, 'D': obj.option_d}

class TestSerializer(serializers.ModelSerializer):
    subject_name = serializers.CharField(source='get_subject_display', read_only=True)
    question_count = serializers.IntegerField(source='questions.count', read_only=True)

    class Meta:
        model = Test
        fields = ['id', 'title', 'subject', 'subject_name', 'grade', 'duration_minutes', 'question_count']

class TestDetailSerializer(TestSerializer):
    questions = QuestionSerializer(many=True, read_only=True)
    class Meta(TestSerializer.Meta):
        fields = TestSerializer.Meta.fields + ['questions']

class AttemptSerializer(serializers.ModelSerializer):
    class Meta:
        model = TestAttempt
        fields = '__all__'
        read_only_fields = ['score', 'total', 'completed_at']

class TeamSerializer(serializers.ModelSerializer):
    members_count = serializers.IntegerField(source='members.count', read_only=True)
    class Meta:
        model = Team
        fields = ['id', 'name', 'school', 'captain', 'points', 'members', 'members_count']
        read_only_fields = ['captain']

class CertificateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Certificate
        fields = '__all__'
        read_only_fields = ['student', 'code', 'issued_at']

class RegisterSerializer(serializers.Serializer):
    username = serializers.CharField(max_length=150)
    password = serializers.CharField(write_only=True, min_length=6)
    first_name = serializers.CharField(max_length=80, required=False, allow_blank=True)
    last_name = serializers.CharField(max_length=80, required=False, allow_blank=True)

    def validate_username(self, value):
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError('Bu foydalanuvchi nomi band.')
        return value

    def create(self, validated_data):
        return User.objects.create_user(**validated_data)
