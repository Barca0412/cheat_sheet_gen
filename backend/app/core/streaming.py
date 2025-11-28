"""
Streaming Event Models for Real-Time Processing Dashboard
"""

from typing import Literal, Any, Dict, Optional
from pydantic import BaseModel


class LogEvent(BaseModel):
    """Log message event"""
    type: Literal["log"] = "log"
    message: str
    level: Literal["info", "success", "warning", "error"] = "info"


class PhaseEvent(BaseModel):
    """Agent phase change event"""
    type: Literal["phase"] = "phase"
    agent: Literal["vision", "logic", "layout"]
    status: Literal["started", "completed"] = "started"


class StatUpdateEvent(BaseModel):
    """Statistics update event"""
    type: Literal["stat_update"] = "stat_update"
    key: str  # pages_scanned, formulas_detected, chunks_embedded, blocks_generated, exam_refs
    value: int
    delta: int = 0  # Change from previous value


class BlockPreviewEvent(BaseModel):
    """Preview of a generated block"""
    type: Literal["block_preview"] = "block_preview"
    block_type: str
    title: str
    priority: str


class ResultEvent(BaseModel):
    """Final result event with complete project data"""
    type: Literal["result"] = "result"
    data: Dict[str, Any]


class DeltaResultEvent(BaseModel):
    """Delta result event with only new blocks (for incremental upload)"""
    type: Literal["delta_result"] = "delta_result"
    new_blocks: list
    new_abbreviations: Dict[str, str] = {}


class ErrorEvent(BaseModel):
    """Error event"""
    type: Literal["error"] = "error"
    message: str
    details: Optional[str] = None


class FileProgressEvent(BaseModel):
    """File processing progress event"""
    type: Literal["file_progress"] = "file_progress"
    filename: str
    source_type: str  # slides, exams, notes
    status: Literal["pending", "processing", "completed", "error"]
    pages: int = 0
    formulas: int = 0


# Union type for all events
StreamEvent = LogEvent | PhaseEvent | StatUpdateEvent | BlockPreviewEvent | ResultEvent | DeltaResultEvent | ErrorEvent | FileProgressEvent


def emit_event(event: BaseModel) -> str:
    """Serialize event to NDJSON line"""
    return event.model_dump_json() + "\n"
