# SPDX-License-Identifier: AGPL-3.0-or-later


class LicenseHeaderMiddleware:
    """Attach AGPL-3.0-or-later attribution header to backend responses."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)
        response["X-Testify-License"] = "AGPL-3.0-or-later"
        return response
