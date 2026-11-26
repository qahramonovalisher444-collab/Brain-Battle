from django.contrib.auth.models import User
from django.test import TestCase
from rest_framework.test import APIClient
from .models import Question, Test


class ChallengeTests(TestCase):
    def setUp(self):
        self.creator = User.objects.create_user(username='creator', password='password')
        self.friend = User.objects.create_user(username='friend', password='password')
        self.third = User.objects.create_user(username='third', password='password')
        self.test = Test.objects.create(title='IT', subject='it', grade=8)
        self.question = Question.objects.create(test=self.test, text='?', option_a='1', option_b='2', option_c='3', option_d='4', correct_option='B', points=10)
        self.client = APIClient()

    def test_invitation_scores_and_limits_participants(self):
        self.client.force_authenticate(self.creator)
        response = self.client.post('/api/challenges/', {'test': self.test.id}, format='json')
        self.assertEqual(response.status_code, 201)
        url = f"/api/challenges/{response.data['code']}/"
        self.assertEqual(self.client.post(url, {'answers': {}}, format='json').status_code, 400)
        self.client.force_authenticate(self.friend)
        response = self.client.post(url + 'join/', {}, format='json')
        self.assertIsNotNone(response.data['started_at'])
        self.client.force_authenticate(self.creator)
        response = self.client.post(url, {'answers': {str(self.question.id): 'B'}}, format='json')
        self.assertEqual(response.data['creator_score'], 10)
        self.assertEqual(self.client.post(url, {'answers': {}}, format='json').status_code, 400)
        self.client.force_authenticate(self.friend)
        response = self.client.post(url, {'answers': {str(self.question.id): 'A'}}, format='json')
        self.assertEqual(response.data['opponent_score'], 0)
        self.client.force_authenticate(self.third)
        self.assertEqual(self.client.get(url).status_code, 403)

    def test_public_write_and_invalid_input_are_rejected(self):
        self.assertEqual(self.client.post('/api/schools/', {'name': 'Fake'}, format='json').status_code, 405)
        self.assertEqual(self.client.post('/api/attempts/', {'test': self.test.id, 'answers': []}, format='json').status_code, 400)
        self.client.force_authenticate(self.creator)
        self.assertEqual(self.client.post('/api/challenges/', {'test': 'invalid'}, format='json').status_code, 400)

    def test_guest_can_complete_a_test(self):
        response = self.client.post('/api/attempts/', {'test': self.test.id, 'student_name': 'Ali', 'answers': {str(self.question.id): 'B'}}, format='json')
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data['score'], 10)
        self.assertEqual(response.data['total'], 10)

    def test_duplicate_username_is_a_validation_error(self):
        response = self.client.post('/api/register/', {'username': 'creator', 'password': 'password'}, format='json')
        self.assertEqual(response.status_code, 400)
