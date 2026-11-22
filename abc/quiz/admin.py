from django.contrib import admin
from .models import School, Test, Question, TestAttempt, Team, Certificate

@admin.register(School)
class SchoolAdmin(admin.ModelAdmin):
    list_display = ('name', 'city', 'points', 'wins')
    search_fields = ('name', 'city')

class QuestionInline(admin.TabularInline):
    model = Question
    extra = 0

@admin.register(Test)
class TestAdmin(admin.ModelAdmin):
    list_display = ('title', 'subject', 'grade', 'published', 'duration_minutes')
    list_filter = ('subject', 'grade', 'published')
    search_fields = ('title',)
    inlines = [QuestionInline]

@admin.register(TestAttempt)
class AttemptAdmin(admin.ModelAdmin):
    list_display = ('student_name', 'test', 'score', 'total', 'completed_at')
    list_filter = ('test__subject', 'test__grade')
    search_fields = ('student_name',)

@admin.register(Team)
class TeamAdmin(admin.ModelAdmin):
    list_display = ('name', 'school', 'captain', 'points')
    filter_horizontal = ('members',)

@admin.register(Certificate)
class CertificateAdmin(admin.ModelAdmin):
    list_display = ('code', 'student', 'title', 'score', 'issued_at')
    search_fields = ('code', 'student__username')
