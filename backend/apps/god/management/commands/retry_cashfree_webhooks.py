from django.core.management.base import BaseCommand
from django.utils import timezone

from apps.god import services
from apps.god.models import CashfreeWebhookEvent


class Command(BaseCommand):
    help = "Retry failed/pending Cashfree webhook events."

    def add_arguments(self, parser):
        parser.add_argument("--limit", type=int, default=50, help="Max events to process")
        parser.add_argument("--max-attempts", type=int, default=5, help="Max attempts per event")

    def handle(self, *args, **options):
        limit = options["limit"]
        max_attempts = options["max_attempts"]

        events = (
            CashfreeWebhookEvent.objects.filter(status__in=["pending", "failed"], attempts__lt=max_attempts)
            .order_by("received_at")[:limit]
        )

        processed = 0
        for event in events:
            try:
                result = services.process_cashfree_webhook(event.payload, event=event)
                event.attempts += 1

                if result.get("status") == "SUCCESS":
                    event.status = "processed"
                    event.processed_at = timezone.now()
                    services.log_webhook_event(
                        "success",
                        f"Cashfree webhook retry processed: {result.get('order_id')}",
                        result,
                    )
                elif result.get("status") == "FAILED":
                    event.status = "failed"
                    services.log_webhook_event(
                        "warning",
                        f"Cashfree webhook retry failed: {result.get('order_id')}",
                        result,
                    )
                elif result.get("status") == "NOT_FOUND":
                    event.status = "failed"
                    event.last_error = "Order not found."
                    services.log_webhook_event(
                        "warning",
                        "Cashfree webhook retry order not found",
                        result,
                    )
                else:
                    event.status = "pending"
                    services.log_webhook_event(
                        "info",
                        f"Cashfree webhook retry pending: {result.get('order_id')}",
                        result,
                    )

                event.save(update_fields=["order_id", "transaction", "attempts", "status", "processed_at", "last_error"])
                processed += 1
            except Exception as exc:
                event.attempts += 1
                event.status = "failed"
                event.last_error = str(exc)
                event.save(update_fields=["attempts", "status", "last_error"])
                services.log_webhook_event(
                    "error",
                    "Cashfree webhook retry error",
                    {"error": str(exc), "event_id": str(event.id)},
                )

        self.stdout.write(self.style.SUCCESS(f"Processed {processed} webhook event(s)."))
