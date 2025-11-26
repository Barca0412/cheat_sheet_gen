from typing import List, Literal, Optional
from pydantic import BaseModel, Field
import uuid


class HeightEstimateResponse(BaseModel):
    """Height estimation for a single block"""
    block_id: str
    block_title: str
    block_type: str
    estimated_height: float
    char_count: int
    priority: str


class CompressionSuggestionResponse(BaseModel):
    """Suggestion for reducing content size"""
    block_id: str
    block_title: str
    action: Literal['shorten', 'convert_pseudocode', 'delete', 'abbreviate']
    description: str
    estimated_savings: float
    priority: str


class OverflowAnalysisResponse(BaseModel):
    """Complete overflow analysis result"""
    total_estimated_height: float
    capacity: float
    overflow_percentage: float
    is_overflowing: bool
    block_heights: List[HeightEstimateResponse]
    suggestions: List[CompressionSuggestionResponse]


class ContentBlock(BaseModel):
    """Knowledge Block - The fundamental unit of the cheatsheet"""
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    type: Literal["text", "code", "table", "equation", "list"]
    title: Optional[str] = None
    priority: Literal["high", "medium", "low"] = "medium"
    
    # For 'text' type
    content_markdown: Optional[str] = None 
    
    # For 'code' type
    code_language: Optional[str] = None  # e.g., "python", "cpp"
    code_content: Optional[str] = None
    
    # For 'table' type
    table_headers: Optional[List[str]] = None
    table_rows: Optional[List[List[str]]] = None
    
    # For 'equation' type
    latex_equation: Optional[str] = None  # e.g., "E=mc^2"
    
    # For 'list' type
    list_items: Optional[List[str]] = None

    # UI State (not sent to LaTeX)
    is_flagged_for_deletion: bool = False
    suggestion_note: Optional[str] = None


class CheatsheetConfig(BaseModel):
    """Configuration for the cheatsheet layout and rendering"""
    layout_columns: Literal[2, 3, 4] = 3
    font_size: Literal["small", "medium", "large"] = "small"
    conciseness_level: Literal["verbose", "telegraphic"] = "telegraphic"


class CheatsheetProject(BaseModel):
    """Complete cheatsheet project state"""
    project_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    config: CheatsheetConfig = Field(default_factory=CheatsheetConfig)
    blocks: List[ContentBlock] = Field(default_factory=list)
    abbreviation_map: dict[str, str] = Field(default_factory=dict)
