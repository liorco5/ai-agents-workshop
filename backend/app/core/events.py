from collections import defaultdict
from dataclasses import dataclass, field
from datetime import datetime, timezone
import logging
from typing import Any, Callable

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class DomainEvent:
    """Structured domain event used to decouple core business flows from future AI agents."""

    event_type: str
    payload: dict[str, Any]
    actor_id: int | None = None
    occurred_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))


EventHandler = Callable[[DomainEvent], None]


class InProcessEventBus:
    """Lightweight event bus prepared for Phase 2+ LangGraph agent workflows and Redis Streams."""

    def __init__(self) -> None:
        self._subscribers: dict[str, list[EventHandler]] = defaultdict(list)

    def subscribe(self, event_type: str, handler: EventHandler) -> None:
        if handler not in self._subscribers[event_type]:
            self._subscribers[event_type].append(handler)

    def publish(self, event: DomainEvent) -> None:
        handlers = list(self._subscribers.get(event.event_type, [])) + list(
            self._subscribers.get("*", [])
        )
        for handler in handlers:
            try:
                handler(event)
            except Exception:
                logger.exception(
                    "Event handler failed for event_type=%s", event.event_type
                )


event_bus = InProcessEventBus()
