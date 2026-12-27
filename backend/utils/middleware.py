# Copyright (c) 2026 Sharkgrid. All rights reserved.


class LicenseHeaderMiddleware:
    """Attach Sharkgrid proprietary attribution header to backend responses."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)
        response["X-Testify-License"] = "Proprietary (Sharkgrid)"
        return response
