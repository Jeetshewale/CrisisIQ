import os
import sys
from pathlib import Path

import pytest

# Settings are read when the app is imported, so set test values first.
os.environ["JWT_SECRET_KEY"] = "test-secret-" + "x" * 40
os.environ["ADMIN_SIGNUP_CODE"] = "test-admin-code"
os.environ["DATABASE_URL"] = "sqlite:///./test_crisisiq.db"
os.environ.setdefault("CREWAI_BASE_URL", "")
os.environ.setdefault("CREWAI_BEARER_TOKEN", "")
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402


@pytest.fixture()
def client():
    with TestClient(app) as c:
        yield c


def pytest_sessionfinish(session, exitstatus):
    Path("test_crisisiq.db").unlink(missing_ok=True)
