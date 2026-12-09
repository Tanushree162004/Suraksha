from typing import Any

from fastapi import APIRouter, Depends

from app.api.deps import get_current_user
from app.mcp.server import mcp_server
from app.models.user import User

router = APIRouter(prefix="/mcp", tags=["MCP Server"])


@router.get("/tools")
async def list_registered_mcp_tools(
    current_user: User = Depends(get_current_user),
) -> dict[str, Any]:
    """Return tools exposed by the standalone Suraksha MCP server."""
    tools = await mcp_server.list_tools()
    return {
        "server_name": mcp_server.name,
        "tool_count": len(tools),
        "tools": [
            {
                "name": t.name,
                "description": t.description,
                "input_schema": getattr(t, "input_schema", None) or getattr(t, "inputSchema", {}),
            }
            for t in tools
        ],
    }
