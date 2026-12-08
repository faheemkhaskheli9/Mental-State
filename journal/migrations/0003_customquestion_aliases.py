from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [('journal', '0002_sessionresult_answer_format')]
    operations = [migrations.AddField(model_name='customquestion', name='aliases', field=models.JSONField(default=list, blank=True))]
