from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [('quiz', '0001_initial')]

    operations = [
        migrations.AlterField(
            model_name='test',
            name='subject',
            field=models.CharField(choices=[('matematika', 'Matematika'), ('fizika', 'Fizika'), ('kimyo', 'Kimyo'), ('ingliz_tili', 'Ingliz tili'), ('it', 'IT')], max_length=30),
        ),
    ]
