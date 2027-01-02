import uuid
from django.conf import settings
from django.db import models

CATEGORIES = ("Arithmetic", "Logic", "Pattern", "Deduction", "Memory", "Attention", "AI", "Programming", "Medical", "Visual", "Spatial", "Reaction", "Personal")
LEVELS = ("easy", "medium", "hard", "expert")

class SessionResult(models.Model):
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    record_id = models.UUIDField(default=uuid.uuid4)
    date = models.DateField()
    category = models.CharField(max_length=20)
    difficulty = models.CharField(max_length=8)
    answer_format = models.CharField(max_length=8, default='standard')
    task_version = models.PositiveSmallIntegerField(default=1)
    total = models.PositiveSmallIntegerField()
    scored = models.PositiveSmallIntegerField()
    correct = models.PositiveSmallIntegerField()
    skipped = models.PositiveSmallIntegerField(default=0)
    seconds = models.FloatField()
    reaction = models.JSONField(null=True, blank=True)
    class Meta:
        constraints = [models.UniqueConstraint(fields=["owner", "record_id"], name="unique_owner_session")]
        ordering = ["-date", "-id"]

class Checkin(models.Model):
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    date = models.DateField()
    sleep = models.DecimalField(max_digits=4, decimal_places=2, null=True, blank=True)
    mood = models.PositiveSmallIntegerField(null=True, blank=True)
    stress = models.PositiveSmallIntegerField(null=True, blank=True)
    fatigue = models.PositiveSmallIntegerField(null=True, blank=True)
    class Meta:
        constraints = [models.UniqueConstraint(fields=["owner", "date"], name="unique_owner_checkin")]
        ordering = ["-date"]

class CustomQuestion(models.Model):
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    record_id = models.UUIDField(default=uuid.uuid4)
    prompt = models.CharField(max_length=500)
    difficulty = models.CharField(max_length=8)
    kind = models.CharField(max_length=12)
    answer = models.CharField(max_length=500, null=True, blank=True)
    options = models.JSONField(default=list, blank=True)
    aliases = models.JSONField(default=list, blank=True)
    class Meta:
        constraints = [models.UniqueConstraint(fields=["owner", "record_id"], name="unique_owner_question")]
        ordering = ["-id"]

class AttemptCounter(models.Model):
    # A keyed hash of the action and email or address; the raw values are never stored.
    key = models.CharField(max_length=64, unique=True)
    count = models.PositiveIntegerField(default=0)
    expires_at = models.DateTimeField(db_index=True)
