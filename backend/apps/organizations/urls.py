from django.urls import path

from apps.organizations.views import (
    AdminDailyStationKeyView,
    AdminDownloadTestifyOSView,
    AdminOrganizationPlanView,
    AdminOrganizationPlanUpgradeView,
    AdminOrganizationStatsView,
    AdminOrganizationView,
    ApproveStationView,
    EnrollLabStationView,
    RevokeStationView,
    StationListView,
    VerifyStationKeyView,
)

urlpatterns = [
    path("organization/", AdminOrganizationView.as_view()),
    path("organization/stats/", AdminOrganizationStatsView.as_view()),
    path("organization/plan/", AdminOrganizationPlanView.as_view()),
    path("organization/plan/upgrade/", AdminOrganizationPlanUpgradeView.as_view()),
    path("organization/daily-station-key/", AdminDailyStationKeyView.as_view()),
    path("organization/download-iso/", AdminDownloadTestifyOSView.as_view()),
    path("station/verify-key/", VerifyStationKeyView.as_view()),
    path("stations/", StationListView.as_view()),
    path("stations/enroll/", EnrollLabStationView.as_view()),
    path("stations/<uuid:station_id>/approve/", ApproveStationView.as_view()),
    path("stations/<uuid:station_id>/revoke/", RevokeStationView.as_view()),
]
