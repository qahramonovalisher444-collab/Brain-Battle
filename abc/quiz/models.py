from django.db import models
from django.contrib.auth.models import User
import uuid

class School(models.Model):
    name = models.CharField(max_length=160)
    city = models.CharField(max_length=80, default='Toshkent')
    points = models.PositiveIntegerField(default=0)
    wins = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['-points', 'name']

    def __str__(self):
        return self.name

class Test(models.Model):
    SUBJECTS = [('matematika', 'Matematika'), ('fizika', 'Fizika'), ('kimyo', 'Kimyo'), ('ingliz_tili', 'Ingliz tili'), ('it', 'IT')]
    title = models.CharField(max_length=180)
    subject = models.CharField(max_length=30, choices=SUBJECTS)
    grade = models.PositiveSmallIntegerField()
    duration_minutes = models.PositiveSmallIntegerField(default=20)
    published = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['grade', 'subject']
        constraints = [models.UniqueConstraint(fields=['subject', 'grade'], name='one_test_per_subject_grade')]

    def __str__(self):
        return f'{self.grade}-sinf · {self.get_subject_display()}'

class Question(models.Model):
    test = models.ForeignKey(Test, related_name='questions', on_delete=models.CASCADE)
    text = models.TextField()
    option_a = models.CharField(max_length=255)
    option_b = models.CharField(max_length=255)
    option_c = models.CharField(max_length=255)
    option_d = models.CharField(max_length=255)
    correct_option = models.CharField(max_length=1, choices=[('A','A'),('B','B'),('C','C'),('D','D')])
    points = models.PositiveSmallIntegerField(default=10)

    def __str__(self):
        return self.text[:70]

class TestAttempt(models.Model):
    test = models.ForeignKey(Test, on_delete=models.CASCADE, related_name='attempts')
    student_name = models.CharField(max_length=120)
    score = models.PositiveIntegerField(default=0)
    total = models.PositiveIntegerField(default=0)
    completed_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-completed_at']

class Team(models.Model):
    name = models.CharField(max_length=120)
    school = models.ForeignKey(School, related_name='teams', on_delete=models.CASCADE)
    captain = models.ForeignKey(User, related_name='captained_teams', on_delete=models.CASCADE)
    points = models.PositiveIntegerField(default=0)
    members = models.ManyToManyField(User, related_name='teams', blank=True)

    def __str__(self):
        return f'{self.name} · {self.school.name}'

class Certificate(models.Model):
    student = models.ForeignKey(User, related_name='certificates', on_delete=models.CASCADE)
    title = models.CharField(max_length=180, default='BrainBattle ishtirokchisi')
    test = models.ForeignKey(Test, null=True, blank=True, on_delete=models.SET_NULL)
    score = models.PositiveIntegerField(default=0)
    code = models.CharField(max_length=32, unique=True)
    issued_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f'{self.student.username} · {self.code}'

class Challenge(models.Model):
    code = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    test = models.ForeignKey(Test, on_delete=models.CASCADE)
    creator = models.ForeignKey(User, related_name='created_challenges', on_delete=models.CASCADE)
    opponent = models.ForeignKey(User, related_name='joined_challenges', null=True, blank=True, on_delete=models.CASCADE)
    creator_score = models.PositiveIntegerField(null=True, blank=True)
    opponent_score = models.PositiveIntegerField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    started_at = models.DateTimeField(null=True, blank=True)
