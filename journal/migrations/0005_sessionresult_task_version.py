from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("journal", "0004_attemptcounter")]
    operations = [
        migrations.AddField(
            model_name="sessionresult", name="task_version",
            field=models.PositiveSmallIntegerField(default=1),
        ),
    ]
