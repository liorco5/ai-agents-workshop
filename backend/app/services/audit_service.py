import json
from typing import Any
from sqlalchemy.orm import Session

from app.models.audit_log import AuditLog
from app.models.student import Student


def record_audit(
    db: Session,
    *,
    actor: Student | None,
    action: str,
    entity_type: str,
    entity_id: int | str | None = None,
    details: dict[str, Any] | str | None = None,
    actor_email_override: str | None = None,
) -> AuditLog:
    """Persist an immutable audit log entry inside the current session."""
    if isinstance(details, dict):
        serialized = json.dumps(details, ensure_ascii=False, default=str)
    elif isinstance(details, str):
        serialized = details
    else:
        serialized = "{}"

    entry = AuditLog(
        actor_id=actor.id if actor else None,
        actor_email=actor.email if actor else (actor_email_override or "system"),
        action=action,
        entity_type=entity_type,
        entity_id=str(entity_id) if entity_id is not None else None,
        details=serialized,
    )
    db.add(entry)
    return entry
