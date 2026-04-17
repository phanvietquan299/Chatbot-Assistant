from django.urls import path

from activity_logs.views import ActivityLogListView, MonitoringOverviewView

urlpatterns = [
    path("", ActivityLogListView.as_view(), name="activity-log-list"),
    path("monitoring/", MonitoringOverviewView.as_view(), name="monitoring-overview"),
]
