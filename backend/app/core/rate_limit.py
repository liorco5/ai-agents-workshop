from collections import defaultdict, deque
from collections.abc import Callable
import threading
import time

from fastapi import HTTPException, Request, status


class SlidingWindowRateLimiter:
    """Lightweight in-memory sliding-window rate limiter safe for single-worker FastAPI deploys."""

    def __init__(self) -> None:
        self._hits: dict[tuple[str, str], deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()

    def check(self, scope: str, key: str, max_requests: int, window_seconds: int) -> int | None:
        """Record a request. Returns retry-after seconds if limited, else None."""
        now = time.monotonic()
        cutoff = now - window_seconds
        bucket_key = (scope, key)

        with self._lock:
            bucket = self._hits[bucket_key]
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()

            if len(bucket) >= max_requests:
                retry_after = max(1, int(window_seconds - (now - bucket[0])) + 1)
                return retry_after

            bucket.append(now)
            return None

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()


limiter = SlidingWindowRateLimiter()


def _client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        first = forwarded.split(",")[0].strip()
        if first:
            return first
    if request.client and request.client.host:
        return request.client.host
    return "unknown"


def rate_limit(
    scope: str,
    *,
    max_requests: int,
    window_seconds: int = 60,
    detail: str = "בוצעו יותר מדי בקשות בזמן קצר. אנא נסו שוב בעוד רגע.",
) -> Callable[[Request], None]:
    def _dependency(request: Request) -> None:
        retry_after = limiter.check(
            scope=scope,
            key=_client_ip(request),
            max_requests=max_requests,
            window_seconds=window_seconds,
        )
        if retry_after is not None:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=detail,
                headers={"Retry-After": str(retry_after)},
            )

    return _dependency


def reset_rate_limits() -> None:
    limiter.reset()
