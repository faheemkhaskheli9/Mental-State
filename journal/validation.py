import unicodedata
import uuid
from datetime import date, timedelta
from .models import CATEGORIES, LEVELS

def require(condition, message):
    if not condition:
        raise ValueError(message)

def date_value(value):
    require(isinstance(value, str), "Invalid date.")
    try:
        parsed = date.fromisoformat(value)
    except ValueError:
        raise ValueError("Invalid date.") from None
    require(parsed.isoformat() == value and parsed <= date.today() + timedelta(days=1), "Invalid date.")
    return parsed

def integer(value, low, high):
    require(type(value) is int and low <= value <= high, "Invalid integer measurement.")
    return value

def number(value, low, high):
    require(type(value) in (int, float) and low <= value <= high, "Invalid numeric measurement.")
    return float(value)

def choice(value, allowed):
    require(value in allowed, "Invalid choice.")
    return value

def text(value, limit=500):
    require(isinstance(value, str) and 0 < len(value.strip()) <= limit, "Invalid text.")
    # PostgreSQL text columns cannot store NUL.
    require("\x00" not in value, "Invalid text.")
    return value.strip()

def identifier(raw):
    return uuid.UUID(str(raw["record_id"]))

def session(raw):
    total = integer(raw.get("total"), 1, 20)
    scored = integer(raw.get("scored"), 0, total)
    correct = integer(raw.get("correct"), 0, scored)
    skipped = integer(raw.get("skipped", 0), 0, total)
    category = choice(raw.get("category"), CATEGORIES)
    answer_format = choice(raw.get("answer_format", "standard"), ("standard", "written"))
    require(answer_format == "standard" or category in ("Logic", "Deduction", "AI", "Programming", "Medical", "Spatial", "Personal"), "Invalid answer format for category.")
    reaction = raw.get("reaction")
    if reaction is not None:
        require(category == "Reaction" and isinstance(reaction, dict), "Invalid reaction record.")
        valid = integer(reaction.get("valid"), 0, correct)
        early = integer(reaction.get("early"), 0, total-correct)
        median = reaction.get("medianMs")
        require((valid == 0) == (median is None), "Invalid reaction median.")
        reaction = {"valid": valid, "early": early, "medianMs": None if median is None else number(median, 0, 86400000)}
    require(category == "Personal" or scored == total, "Incomplete scoring.")
    require(correct <= total-skipped, "Skipped tasks cannot be correct.")
    return {"date": date_value(raw.get("date")), "category": category,
            "difficulty": choice(raw.get("difficulty"), LEVELS), "answer_format": answer_format,
            "task_version": integer(raw.get("task_version", 1), 1, 100), "total": total,
            "scored": scored, "correct": correct, "skipped": skipped,
            "seconds": number(raw.get("seconds"), 0, 86400), "reaction": reaction}

def checkin(raw):
    values = {"date": date_value(raw.get("date"))}
    for name in ("mood", "stress", "fatigue"):
        value = raw.get(name)
        values[name] = None if value is None else integer(value, 1, 5)
    sleep = raw.get("sleep")
    if sleep is not None:
        sleep = number(sleep, 0, 24)
        require((sleep*4).is_integer(), "Sleep must use quarter-hour increments.")
    values["sleep"] = sleep
    require(any(values[k] is not None for k in ("sleep", "mood", "stress", "fatigue")), "At least one measurement is required.")
    return values

def question(raw):
    kind = choice(raw.get("kind"), ("reflection", "text", "choice"))
    answer = None if kind == "reflection" else text(raw.get("answer"))
    options = []
    if kind == "choice":
        supplied = raw.get("options")
        require(isinstance(supplied, list) and 2 <= len(supplied) <= 20, "Provide 2–20 options.")
        options = [text(v) for v in supplied]
        # The same comparison as validChoices in engine.mjs.
        require(len({unicodedata.normalize("NFC", v.lower()) for v in options}) == len(options) and answer in options, "Invalid options or answer.")
    supplied_aliases = raw.get("aliases", [])
    require(isinstance(supplied_aliases, list) and len(supplied_aliases) <= 10, "Provide at most 10 alternative answers.")
    require(kind != "reflection" or not supplied_aliases, "Reflections cannot have alternative answers.")
    aliases = [text(value) for value in supplied_aliases]
    seen = {v.lower() for v in ([answer] if answer is not None else []) + options}
    for alias in aliases:
        require(alias.lower() not in seen, "Alternative answers must be distinct from expected answer and options.")
        seen.add(alias.lower())
    return {"prompt": text(raw.get("prompt")), "difficulty": choice(raw.get("difficulty"), LEVELS),
            "kind": kind, "answer": answer, "options": options, "aliases": aliases}
