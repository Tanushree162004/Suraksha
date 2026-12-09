from fastapi import APIRouter

from app.api.v1 import (
    agent,
    alerts,
    approvals,
    auth,
    caregivers,
    check_ins,
    mcp_info,
    medications,
    routines,
    summaries,
    users,
)

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(users.router)
api_router.include_router(caregivers.router)
api_router.include_router(routines.router)
api_router.include_router(medications.router)
api_router.include_router(check_ins.router)
api_router.include_router(alerts.router)
api_router.include_router(approvals.router)
api_router.include_router(summaries.router)
api_router.include_router(agent.router)
api_router.include_router(mcp_info.router)
