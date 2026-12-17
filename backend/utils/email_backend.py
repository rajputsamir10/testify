import logging
import os
import resend
from django.core.mail.backends.base import BaseEmailBackend
from django.conf import settings

logger = logging.getLogger(__name__)


class ResendEmailBackend(BaseEmailBackend):
    def __init__(self, fail_silently=False, **kwargs):
        super().__init__(fail_silently=fail_silently, **kwargs)
        self.api_key = getattr(settings, 'EMAIL_HOST_PASSWORD', os.environ.get('RESEND_API_KEY'))
        resend.api_key = self.api_key

    def send_messages(self, email_messages):
        if not email_messages:
            return 0

        if not self.api_key:
            if getattr(settings, 'DEBUG', False):
                logger.warning("RESEND_API_KEY not configured. Falling back to console output.")
                for message in email_messages:
                    print(f"\n================ [DEV CONSOLE EMAIL] ================\nTo: {message.to}\nSubject: {message.subject}\nBody:\n{message.body}\n====================================================\n")
                return len(email_messages)
            if not self.fail_silently:
                raise ValueError("Resend API key is missing. Please set RESEND_API_KEY in your .env.")
            return 0

        num_sent = 0
        for message in email_messages:
            try:
                # Prepare Resend payload
                from_email = message.from_email or getattr(settings, 'DEFAULT_FROM_EMAIL', 'Testify <noreply@testify.software>')
                payload = {
                    "from": from_email,
                    "to": message.to,
                    "subject": message.subject,
                }

                # Check for HTML content if it's an EmailMultiAlternatives
                if hasattr(message, 'alternatives') and message.alternatives:
                    for alt_content, alt_type in message.alternatives:
                        if alt_type == "text/html":
                            payload["html"] = alt_content
                            break

                # Handle standard body based on content_subtype
                if "html" not in payload and message.body:
                    if hasattr(message, 'content_subtype') and message.content_subtype == "html":
                        payload["html"] = message.body
                    else:
                        payload["text"] = message.body
                elif "html" in payload and message.body:
                    payload["text"] = message.body

                # Send using the official Resend SDK
                resend.Emails.send(payload)
                num_sent += 1
            except Exception as e:
                logger.error("Resend API send error to %s: %s", message.to, e)
                if getattr(settings, 'DEBUG', False):
                    print(f"\n================ [DEV EMAIL - RESEND FAILED ({e})] ================\nTo: {message.to}\nSubject: {message.subject}\nBody:\n{message.body}\n=================================================================\n")
                    num_sent += 1
                elif not self.fail_silently:
                    raise e
        return num_sent
