import os
import resend
from django.core.mail.backends.base import BaseEmailBackend
from django.conf import settings

class ResendEmailBackend(BaseEmailBackend):
    def __init__(self, fail_silently=False, **kwargs):
        super().__init__(fail_silently=fail_silently, **kwargs)
        self.api_key = getattr(settings, 'EMAIL_HOST_PASSWORD', os.environ.get('RESEND_API_KEY'))
        resend.api_key = self.api_key

    def send_messages(self, email_messages):
        if not email_messages:
            return 0
            
        if not self.api_key:
            if not self.fail_silently:
                raise ValueError("Resend API key is missing. Please set RESEND_API_KEY in your .env.")
            return 0

        num_sent = 0
        for message in email_messages:
            try:
                # Prepare Resend payload
                payload = {
                    "from": message.from_email or getattr(settings, 'DEFAULT_FROM_EMAIL'),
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
                if not self.fail_silently:
                    raise e
        return num_sent
