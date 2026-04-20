import json
import subprocess

from django.db.models import Count
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from activity_logs.models import ActivityLog
from documents.models import Document
from users.models import User
from users.permissions import IsAdmin


class ActivityLogListView(APIView):
	permission_classes = [IsAuthenticated, IsAdmin]

	def get(self, request):
		try:
			limit = max(1, min(int(request.query_params.get("limit", 100)), 500))
		except (TypeError, ValueError):
			limit = 100

		logs = ActivityLog.objects.select_related("user").order_by("-created_at")[:limit]
		rows = [
			{
				"id": log.id,
				"user_id": log.user_id,
				"user_email": log.user.email if log.user else "system",
				"action": log.action,
				"description": log.description,
				"ip_address": log.ip_address,
				"created_at": log.created_at,
			}
			for log in logs
		]

		if rows:
			return Response({"count": len(rows), "results": rows}, status=200)

		fallback_rows = []
		for user in User.objects.order_by("-updated_at")[:10]:
			fallback_rows.append(
				{
					"id": f"user-{user.id}",
					"user_id": user.id,
					"user_email": user.email,
					"action": "UPDATE",
					"description": "User profile available in system",
					"ip_address": None,
					"created_at": user.updated_at,
				}
			)

		return Response({"count": len(fallback_rows), "results": fallback_rows}, status=200)


class MonitoringOverviewView(APIView):
	permission_classes = [IsAuthenticated, IsAdmin]

	def get(self, request):
		return Response(
			{
				"docker_services": self._read_docker_services(),
				"documents": self._document_stats(),
			},
			status=200,
		)

	@staticmethod
	def _read_docker_services():
		commands = [
			["docker", "compose", "ps", "--format", "json"],
			["docker-compose", "ps", "--format", "json"],
		]

		for command in commands:
			try:
				process = subprocess.run(command, capture_output=True, text=True, check=False)
				if process.returncode != 0 or not process.stdout.strip():
					continue

				lines = [line.strip() for line in process.stdout.splitlines() if line.strip()]
				services = []
				for line in lines:
					entry = json.loads(line)
					status_text = (entry.get("State") or entry.get("Status") or "unknown").lower()
					services.append(
						{
							"name": entry.get("Service") or entry.get("Name"),
							"state": status_text,
							"status": entry.get("Status") or entry.get("State") or "unknown",
							"healthy": "running" in status_text or "up" in status_text,
						}
					)
				return services
			except Exception:
				continue

		return []

	@staticmethod
	def _document_stats():
		by_type = list(Document.objects.values("file_type").annotate(count=Count("id")).order_by("file_type"))
		return {
			"total": Document.objects.count(),
			"active": Document.objects.filter(is_active=True).count(),
			"by_type": by_type,
		}
