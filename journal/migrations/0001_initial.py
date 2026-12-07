import uuid
from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion

class Migration(migrations.Migration):
    initial = True
    dependencies = [migrations.swappable_dependency(settings.AUTH_USER_MODEL)]
    operations = [
        migrations.CreateModel(name="SessionResult", fields=[
            ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
            ("record_id", models.UUIDField(default=uuid.uuid4)), ("date", models.DateField()),
            ("category", models.CharField(max_length=20)), ("difficulty", models.CharField(max_length=8)),
            ("total", models.PositiveSmallIntegerField()), ("scored", models.PositiveSmallIntegerField()),
            ("correct", models.PositiveSmallIntegerField()), ("skipped", models.PositiveSmallIntegerField(default=0)),
            ("seconds", models.FloatField()), ("reaction", models.JSONField(blank=True, null=True)),
            ("owner", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to=settings.AUTH_USER_MODEL)),
        ], options={"ordering": ["-date", "-id"]}),
        migrations.CreateModel(name="Checkin", fields=[
            ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
            ("date", models.DateField()), ("sleep", models.DecimalField(blank=True, decimal_places=2, max_digits=4, null=True)),
            ("mood", models.PositiveSmallIntegerField(blank=True, null=True)), ("stress", models.PositiveSmallIntegerField(blank=True, null=True)),
            ("fatigue", models.PositiveSmallIntegerField(blank=True, null=True)),
            ("owner", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to=settings.AUTH_USER_MODEL)),
        ], options={"ordering": ["-date"]}),
        migrations.CreateModel(name="CustomQuestion", fields=[
            ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
            ("record_id", models.UUIDField(default=uuid.uuid4)), ("prompt", models.CharField(max_length=500)),
            ("difficulty", models.CharField(max_length=8)), ("kind", models.CharField(max_length=12)),
            ("answer", models.CharField(blank=True, max_length=500, null=True)), ("options", models.JSONField(blank=True, default=list)),
            ("owner", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to=settings.AUTH_USER_MODEL)),
        ], options={"ordering": ["-id"]}),
        migrations.AddConstraint(model_name="sessionresult", constraint=models.UniqueConstraint(fields=("owner", "record_id"), name="unique_owner_session")),
        migrations.AddConstraint(model_name="checkin", constraint=models.UniqueConstraint(fields=("owner", "date"), name="unique_owner_checkin")),
        migrations.AddConstraint(model_name="customquestion", constraint=models.UniqueConstraint(fields=("owner", "record_id"), name="unique_owner_question")),
    ]
