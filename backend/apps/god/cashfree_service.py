import requests
from django.conf import settings
from rest_framework.exceptions import ValidationError

class CashfreeService:
    def __init__(self):
        self.app_id = settings.CASHFREE_APP_ID
        self.secret_key = settings.CASHFREE_SECRET_KEY
        self.is_sandbox = settings.CASHFREE_IS_SANDBOX
        
        if self.is_sandbox:
            self.base_url = "https://sandbox.cashfree.com/pg"
        else:
            self.base_url = "https://api.cashfree.com/pg"

    def _get_headers(self):
        return {
            "x-client-id": self.app_id,
            "x-client-secret": self.secret_key,
            "x-api-version": "2023-08-01",
            "Content-Type": "application/json"
        }

    def create_order(self, order_id, amount, customer_id, customer_email, customer_phone, plan_name):
        url = f"{self.base_url}/orders"
        return_url = f"{settings.FRONTEND_URL}/dashboard/settings?order_id={order_id}"
        
        payload = {
            "order_id": order_id,
            "order_amount": float(amount),
            "order_currency": "INR",
            "customer_details": {
                "customer_id": str(customer_id),
                "customer_email": customer_email,
                "customer_phone": customer_phone or "9999999999"
            },
            "order_meta": {
                "return_url": return_url,
                "payment_methods": "cc,dc,nb,upi"
            },
            "order_note": f"Upgrade to {plan_name} plan"
        }
        
        response = requests.post(url, json=payload, headers=self._get_headers())
        if response.status_code != 200:
            raise ValidationError(f"Cashfree Error: {response.json().get('message', 'Unknown error')}")
            
        return response.json()

    def get_order_status(self, order_id):
        url = f"{self.base_url}/orders/{order_id}"
        response = requests.get(url, headers=self._get_headers())
        if response.status_code != 200:
            return None
        return response.json()
