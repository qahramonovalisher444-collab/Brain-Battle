from django.core.management.base import BaseCommand
from quiz.models import Test, Question, School

SUBJECTS = [('matematika', 'Matematika'), ('fizika', 'Fizika'), ('kimyo', 'Kimyo'), ('ingliz_tili', 'Ingliz tili')]

class Command(BaseCommand):
    help = '1-11-sinflar uchun fanlardan demo testlar yaratadi'

    def handle(self, *args, **options):
        created = 0
        for grade in range(1, 12):
            for subject, title in SUBJECTS:
                test, made = Test.objects.get_or_create(subject=subject, grade=grade, defaults={'title': f'{grade}-sinf {title} testi'})
                if made or not test.questions.exists():
                    if subject == 'matematika':
                        n, g = grade + 2, grade
                        text, options, correct = f'Hisoblang: {n} + {g}', [str(n + g), str(n + g + 1), str(n * g), str(n + g - 1)], 'A'
                    elif subject == 'fizika':
                        text, options, correct = 'Tezlikning o‘lchov birligi qaysi?', ['m/s', 'kg', 'N', 'J'], 'A'
                    elif subject == 'kimyo':
                        text, options, correct = 'Suvning kimyoviy formulasi qaysi?', ['CO2', 'H2O', 'O2', 'NaCl'], 'B'
                    else:
                        text, options, correct = '“Kitob” so‘zining inglizcha tarjimasi qaysi?', ['Book', 'School', 'Pen', 'Table'], 'A'
                    Question.objects.create(test=test, text=text, option_a=options[0], option_b=options[1], option_c=options[2], option_d=options[3], correct_option=correct)
                    created += 1
        for name in ['Newton maktabi', 'Zakovat akademiyasi', 'Ilm ziyo maktabi', 'Al-Xorazmiy maktabi']:
            School.objects.get_or_create(name=name)
        self.stdout.write(self.style.SUCCESS(f'{created} ta test savoli yaratildi.'))
