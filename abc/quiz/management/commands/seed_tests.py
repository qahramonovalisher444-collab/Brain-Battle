from django.core.management.base import BaseCommand
from quiz.models import Test, Question, School

SUBJECTS = [('matematika', 'Matematika'), ('fizika', 'Fizika'), ('kimyo', 'Kimyo'), ('ingliz_tili', 'Ingliz tili'), ('it', 'IT')]
IT_QUESTIONS = [
    ('Kompyuterda ma’lumotning eng kichik birligi qaysi?', ['Bayt', 'Bit', 'Gigabayt', 'Kilobayt'], 'B'),
    ('Klaviatura qanday qurilma?', ['Kiritish', 'Chiqarish', 'Saqlash', 'Tarmoq'], 'A'),
    ('Qaysi biri veb-brauzer?', ['Python', 'Chrome', 'Windows', 'USB'], 'B'),
    ('Algoritm nima?', ['Kompyuter ekrani', 'Masalani yechish qadamlari', 'Fayl turi', 'Internet tezligi'], 'B'),
    ('Kuchli parol qanday bo‘lishi kerak?', ['Faqat ism', 'Faqat 123456', 'Uzun va noyob', 'Hamma uchun bir xil'], 'C'),
    ('Fayl nusxasini saqlash nima deb ataladi?', ['Zaxira nusxa', 'Dastur kodi', 'Brauzer', 'Qidiruv'], 'A'),
    ('Qaysi biri dasturlash tili?', ['Python', 'Monitor', 'Sichqoncha', 'Printer'], 'A'),
]

class Command(BaseCommand):
    help = '1-11-sinflar uchun fanlardan demo testlar yaratadi'

    def handle(self, *args, **options):
        created = 0
        for grade in range(1, 12):
            for subject, title in SUBJECTS:
                test, made = Test.objects.get_or_create(subject=subject, grade=grade, defaults={'title': f'{grade}-sinf {title} testi'})
                if subject == 'it' and (not test.questions.exists() or (test.questions.count() == 1 and test.questions.filter(text=IT_QUESTIONS[0][0]).exists())):
                    for text, answers, correct in IT_QUESTIONS:
                        _, question_created = Question.objects.get_or_create(test=test, text=text, defaults={'option_a': answers[0], 'option_b': answers[1], 'option_c': answers[2], 'option_d': answers[3], 'correct_option': correct})
                        created += int(question_created)
                    continue
                if made or not test.questions.exists():
                    if subject == 'matematika':
                        n, g = grade + 2, grade
                        text, options, correct = f'Hisoblang: {n} + {g}', [str(n + g), str(n + g + 1), str(n * g), str(n + g - 1)], 'A'
                    elif subject == 'fizika':
                        text, options, correct = 'Tezlikning o‘lchov birligi qaysi?', ['m/s', 'kg', 'N', 'J'], 'A'
                    elif subject == 'kimyo':
                        text, options, correct = 'Suvning kimyoviy formulasi qaysi?', ['CO2', 'H2O', 'O2', 'NaCl'], 'B'
                    elif subject == 'it':
                        text, options, correct = 'Kompyuterda ma’lumotning eng kichik birligi qaysi?', ['Bayt', 'Bit', 'Gigabayt', 'Kilobayt'], 'B'
                    else:
                        text, options, correct = '“Kitob” so‘zining inglizcha tarjimasi qaysi?', ['Book', 'School', 'Pen', 'Table'], 'A'
                    Question.objects.create(test=test, text=text, option_a=options[0], option_b=options[1], option_c=options[2], option_d=options[3], correct_option=correct)
                    created += 1
        for name in ['Newton maktabi', 'Zakovat akademiyasi', 'Ilm ziyo maktabi', 'Al-Xorazmiy maktabi']:
            School.objects.get_or_create(name=name)
        self.stdout.write(self.style.SUCCESS(f'{created} ta test savoli yaratildi.'))
