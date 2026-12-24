import logging

from app.core.events import DomainEvent, event_bus

logger = logging.getLogger("student_power.agents")


def _on_demand_qualified(event: DomainEvent) -> None:
    """MVP 1 hook: logs qualified campaigns; Phase 2 triggers the LangGraph Research graph."""
    logger.info(
        "[AgentHook] Campaign qualified for future Market Research workflow: %s",
        event.payload,
    )


def _on_campaign_opened(event: DomainEvent) -> None:
    """MVP 1 hook: logs newly opened student campaigns for future demand-clustering agents."""
    logger.info("[AgentHook] New student demand campaign opened: %s", event.payload)


def register_agent_hooks() -> None:
    """Subscribe agent integration hooks to the in-process domain event bus."""
    event_bus.subscribe("demand.qualified", _on_demand_qualified)
    event_bus.subscribe("campaign.opened", _on_campaign_opened)
