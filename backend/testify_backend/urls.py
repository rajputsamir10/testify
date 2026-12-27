# Copyright (c) 2026 Sharkgrid. All rights reserved.
from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path

from django.http import JsonResponse
from apps.organizations.views import (
    RegisterEphemeralStationView,
    StationStatusView,
    VerifyStationKeyView,
)

urlpatterns = [
    path('api/health/', lambda r: JsonResponse({
        'status': 'healthy',
        'platform': 'testify',
        'owner': 'Sharkgrid',
        'license': 'Proprietary',
    })),
    path("admin/", admin.site.urls),
    path("api/auth/", include("apps.accounts.urls")),
    path("api/god/", include("apps.god.urls")),
    path("api/admin/", include("apps.organizations.urls")),
    path("api/admin/", include("apps.departments.urls")),
    path("api/admin/", include("apps.accounts.admin_urls")),
    path("api/teacher/", include("apps.exams.urls")),
    path("api/student/", include("apps.attempts.urls")),
    path("api/questions/", include("apps.questions.urls")),
    path("api/notifications/", include("apps.notifications.urls")),
    path("api/station/verify-key/", VerifyStationKeyView.as_view()),
    path("api/station/register-ephemeral/", RegisterEphemeralStationView.as_view()),
    path("api/station/status/<uuid:station_id>/", StationStatusView.as_view()),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
