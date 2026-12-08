from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("journal", "0001_initial")]
    operations = [
        migrations.AddField(
            model_name="sessionresult", name="answer_format",
            field=models.CharField(default="standard", max_length=8),
        ),
    ]
