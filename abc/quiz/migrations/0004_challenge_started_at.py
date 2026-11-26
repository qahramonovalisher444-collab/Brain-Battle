from django.db import migrations, models

class Migration(migrations.Migration):
    dependencies = [('quiz', '0003_challenge')]
    operations = [migrations.AddField(model_name='challenge', name='started_at', field=models.DateTimeField(blank=True, null=True))]
