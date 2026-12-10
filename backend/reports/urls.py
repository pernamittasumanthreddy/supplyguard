"""Reports URL routes."""

from django.urls import path

from reports.views import ExportReportCSVView

urlpatterns = [
    path("export/<str:dataset>/", ExportReportCSVView.as_view(), name="report-export-csv"),
]
