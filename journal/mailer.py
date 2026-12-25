"""Run account email work off the request thread, so response time does not reveal whether an account exists."""
import logging
from concurrent.futures import ThreadPoolExecutor
from threading import BoundedSemaphore
from django.db import connections

logger = logging.getLogger(__name__)
_slots = BoundedSemaphore(100)
_executor = ThreadPoolExecutor(max_workers=2, thread_name_prefix="account-mail")

def run(job):
    try:
        job()
    except Exception:
        # Do not log addresses, links or account-existence details.
        logger.warning("Account email delivery failed")

def _work(job):
    try:
        run(job)
    finally:
        connections.close_all()
        _slots.release()

def enqueue(job):
    if not _slots.acquire(blocking=False):
        logger.warning("Account email queue is full; message dropped")
        return
    try:
        _executor.submit(_work, job)
    except RuntimeError:
        _slots.release()
        logger.warning("Account email queue is closed; message dropped")
