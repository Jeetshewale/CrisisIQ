"""
Thin async client around the CrewAI AMP REST API for a deployed crew.

Reference (CrewAI AMP docs):
  GET  {base_url}/inputs           -> list required input keys
  POST {base_url}/kickoff          -> {"inputs": {...}} => {"kickoff_id": "..."}
  GET  {base_url}/status/{id}      -> {"status": "running"|"completed"|..., "result": {...}}

All requests must include: Authorization: Bearer <CREWAI_BEARER_TOKEN>

NOTE: exact field names in the /status response (e.g. "status" vs "state",
"result" vs "output") have varied slightly across CrewAI versions. This client
checks common variants defensively -- if your dashboard's raw response uses a
different key, adjust `_extract_status` / `_extract_result` below.
"""
import httpx
from .config import settings

HEADERS = {
    "Authorization": f"Bearer {settings.CREWAI_BEARER_TOKEN}",
    "Content-Type": "application/json",
}

TERMINAL_SUCCESS_STATES = {"completed", "success", "succeeded", "finished"}
TERMINAL_FAILURE_STATES = {"failed", "error", "failure"}


class CrewAIClientError(Exception):
    pass


async def get_required_inputs() -> list[str]:
    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.get(f"{settings.CREWAI_BASE_URL}/inputs", headers=HEADERS)
        resp.raise_for_status()
        data = resp.json()
        return data.get("inputs", [])


async def kickoff(inputs: dict) -> str:
    """Starts a crew execution. Returns the kickoff_id."""
    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.post(
            f"{settings.CREWAI_BASE_URL}/kickoff",
            headers=HEADERS,
            json={"inputs": inputs},
        )
        if resp.status_code >= 400:
            raise CrewAIClientError(f"Kickoff failed ({resp.status_code}): {resp.text}")
        data = resp.json()
        kickoff_id = data.get("kickoff_id") or data.get("task_id") or data.get("id")
        if not kickoff_id:
            raise CrewAIClientError(f"No kickoff_id in response: {data}")
        return kickoff_id


async def get_status(kickoff_id: str) -> dict:
    """Returns the raw status payload for a given kickoff_id."""
    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.get(
            f"{settings.CREWAI_BASE_URL}/status/{kickoff_id}",
            headers=HEADERS,
        )
        resp.raise_for_status()
        return resp.json()


def extract_state(status_payload: dict) -> str:
    """Normalizes the state/status field across CrewAI response variants."""
    raw = (status_payload.get("status") or status_payload.get("state") or "").lower()
    return raw


def is_success(state: str) -> bool:
    return state in TERMINAL_SUCCESS_STATES


def is_failure(state: str) -> bool:
    return state in TERMINAL_FAILURE_STATES


def extract_result(status_payload: dict):
    """Pulls the final action-plan payload out of a completed status response."""
    return (
        status_payload.get("result")
        or status_payload.get("output")
        or status_payload.get("outputs")
        or status_payload
    )
