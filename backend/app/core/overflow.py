"""
Overflow Management Module

Handles height estimation and compression suggestions for cheatsheet content.
Based on the assumption that a single A4 page (front + back) has limited space.
"""

from typing import List, Tuple
from dataclasses import dataclass
from app.models import ContentBlock, CheatsheetConfig, CheatsheetProject


# Constants for A4 page dimensions (in abstract "height units")
# These are calibrated for multi-column LaTeX output
A4_HEIGHT_UNITS = 100  # Usable height per side
MAX_PAGES = 2  # Front + back of single sheet
TOTAL_CAPACITY = A4_HEIGHT_UNITS * MAX_PAGES  # 200 units total


@dataclass
class HeightEstimate:
    """Height estimation for a single block"""
    block_id: str
    block_title: str
    block_type: str
    estimated_height: float
    char_count: int
    priority: str


@dataclass
class CompressionSuggestion:
    """Suggestion for reducing content size"""
    block_id: str
    block_title: str
    action: str  # 'shorten', 'convert_pseudocode', 'delete', 'abbreviate'
    description: str
    estimated_savings: float  # Height units that could be saved
    priority: str  # Block priority for decision making


@dataclass
class OverflowAnalysis:
    """Complete overflow analysis result"""
    total_estimated_height: float
    capacity: float
    overflow_percentage: float
    is_overflowing: bool
    block_heights: List[HeightEstimate]
    suggestions: List[CompressionSuggestion]


def estimate_block_height(block: ContentBlock, config: CheatsheetConfig) -> float:
    """
    Estimate the height a block will occupy in the final PDF.
    
    Height factors:
    - Font size multiplier
    - Column count (more columns = less width = more line wraps)
    - Block type-specific calculations
    """
    # Font size multipliers
    font_multipliers = {
        'small': 0.8,
        'medium': 1.0,
        'large': 1.3
    }
    font_mult = font_multipliers.get(config.font_size, 1.0)
    
    # Column width factor (more columns = narrower = taller)
    col_factor = config.layout_columns / 3.0  # Normalized to 3-column baseline
    
    # Base height per character (calibrated for LaTeX output)
    chars_per_height_unit = 150  # ~150 chars per height unit at baseline
    
    if block.type == 'text':
        content = block.content_markdown or ''
        char_count = len(content)
        # Markdown has some overhead for formatting
        base_height = (char_count / chars_per_height_unit) * 1.1
        
    elif block.type == 'code':
        content = block.code_content or ''
        char_count = len(content)
        lines = content.count('\n') + 1
        # Code uses fixed-width font and preserves lines
        base_height = max(lines * 0.4, char_count / chars_per_height_unit)
        
    elif block.type == 'table':
        headers = block.table_headers or []
        rows = block.table_rows or []
        # Tables have fixed overhead + row height
        header_height = 1.5
        row_height = 0.8
        base_height = header_height + (len(rows) * row_height)
        char_count = sum(len(h) for h in headers) + sum(len(cell) for row in rows for cell in row)
        
    elif block.type == 'equation':
        content = block.latex_equation or ''
        char_count = len(content)
        # Equations typically take moderate fixed height
        base_height = max(1.5, char_count / 200)
        
    elif block.type == 'list':
        items = block.list_items or []
        char_count = sum(len(item) for item in items)
        # Each list item takes minimum height
        base_height = len(items) * 0.6 + (char_count / chars_per_height_unit)
        
    else:
        char_count = 0
        base_height = 1.0
    
    # Title adds overhead
    if block.title:
        base_height += 0.8
    
    # Apply modifiers
    final_height = base_height * font_mult * col_factor
    
    return final_height


def analyze_overflow(project: CheatsheetProject) -> OverflowAnalysis:
    """
    Analyze whether the cheatsheet content exceeds page capacity.
    Returns detailed analysis including per-block heights and compression suggestions.
    """
    block_heights: List[HeightEstimate] = []
    total_height = 0.0
    
    # Calculate height for each block
    for block in project.blocks:
        height = estimate_block_height(block, project.config)
        
        # Get char count for the block
        if block.type == 'text':
            char_count = len(block.content_markdown or '')
        elif block.type == 'code':
            char_count = len(block.code_content or '')
        elif block.type == 'table':
            headers = block.table_headers or []
            rows = block.table_rows or []
            char_count = sum(len(h) for h in headers) + sum(len(cell) for row in rows for cell in row)
        elif block.type == 'equation':
            char_count = len(block.latex_equation or '')
        elif block.type == 'list':
            char_count = sum(len(item) for item in (block.list_items or []))
        else:
            char_count = 0
        
        block_heights.append(HeightEstimate(
            block_id=block.id,
            block_title=block.title or f"Untitled {block.type}",
            block_type=block.type,
            estimated_height=height,
            char_count=char_count,
            priority=block.priority
        ))
        total_height += height
    
    # Calculate overflow
    overflow_percentage = ((total_height - TOTAL_CAPACITY) / TOTAL_CAPACITY * 100) if total_height > TOTAL_CAPACITY else 0
    is_overflowing = total_height > TOTAL_CAPACITY
    
    # Generate suggestions if overflowing
    suggestions: List[CompressionSuggestion] = []
    if is_overflowing:
        suggestions = generate_compression_suggestions(project.blocks, block_heights, project.config)
    
    return OverflowAnalysis(
        total_estimated_height=total_height,
        capacity=TOTAL_CAPACITY,
        overflow_percentage=round(overflow_percentage, 1),
        is_overflowing=is_overflowing,
        block_heights=block_heights,
        suggestions=suggestions
    )


def generate_compression_suggestions(
    blocks: List[ContentBlock],
    block_heights: List[HeightEstimate],
    config: CheatsheetConfig
) -> List[CompressionSuggestion]:
    """
    Generate intelligent suggestions for reducing content size.
    Prioritizes actions based on impact and importance.
    """
    suggestions: List[CompressionSuggestion] = []
    
    # Create lookup for heights
    height_lookup = {bh.block_id: bh for bh in block_heights}
    
    for block in blocks:
        height_info = height_lookup.get(block.id)
        if not height_info:
            continue
        
        title = block.title or f"Untitled {block.type}"
        
        # Suggestion 1: Delete low-priority blocks
        if block.priority == 'low' and height_info.estimated_height > 2:
            suggestions.append(CompressionSuggestion(
                block_id=block.id,
                block_title=title,
                action='delete',
                description=f'Remove low-priority block "{title}"',
                estimated_savings=height_info.estimated_height,
                priority=block.priority
            ))
        
        # Suggestion 2: Shorten long text blocks
        if block.type == 'text' and height_info.char_count > 300:
            savings = height_info.estimated_height * 0.4  # Assume 40% reduction possible
            suggestions.append(CompressionSuggestion(
                block_id=block.id,
                block_title=title,
                action='shorten',
                description=f'Shorten text in "{title}" ({height_info.char_count} chars)',
                estimated_savings=round(savings, 1),
                priority=block.priority
            ))
        
        # Suggestion 3: Convert long code to pseudocode
        if block.type == 'code' and height_info.char_count > 200:
            savings = height_info.estimated_height * 0.5  # Pseudocode typically 50% shorter
            suggestions.append(CompressionSuggestion(
                block_id=block.id,
                block_title=title,
                action='convert_pseudocode',
                description=f'Convert "{title}" to pseudocode',
                estimated_savings=round(savings, 1),
                priority=block.priority
            ))
        
        # Suggestion 4: Delete medium-priority blocks with large height
        if block.priority == 'medium' and height_info.estimated_height > 5:
            suggestions.append(CompressionSuggestion(
                block_id=block.id,
                block_title=title,
                action='delete',
                description=f'Consider removing "{title}" (medium priority, large size)',
                estimated_savings=height_info.estimated_height,
                priority=block.priority
            ))
    
    # Sort suggestions by estimated savings (highest first)
    suggestions.sort(key=lambda s: s.estimated_savings, reverse=True)
    
    # Limit to top 10 suggestions
    return suggestions[:10]


def apply_compression_action(block: ContentBlock, action: str) -> ContentBlock:
    """
    Apply a compression action to a block.
    Returns a new block with the modification applied.
    
    Note: 'shorten' and 'convert_pseudocode' would ideally use LLM,
    but for now we apply simple heuristics.
    """
    if action == 'delete':
        block.is_flagged_for_deletion = True
        return block
    
    if action == 'shorten' and block.type == 'text':
        content = block.content_markdown or ''
        # Simple heuristic: keep first 60% of content
        truncate_at = int(len(content) * 0.6)
        # Try to truncate at sentence boundary
        last_period = content.rfind('.', 0, truncate_at)
        if last_period > truncate_at // 2:
            block.content_markdown = content[:last_period + 1] + '...'
        else:
            block.content_markdown = content[:truncate_at] + '...'
        block.suggestion_note = 'Content shortened by AI'
        return block
    
    if action == 'convert_pseudocode' and block.type == 'code':
        code = block.code_content or ''
        # Simple conversion: remove implementation details, keep structure
        lines = code.split('\n')
        pseudo_lines = []
        for line in lines:
            stripped = line.strip()
            # Keep function definitions, class names, comments
            if stripped.startswith(('def ', 'class ', 'function ', '#', '//', 'for ', 'while ', 'if ', 'else', 'return')):
                # Simplify the line
                if 'def ' in stripped or 'function ' in stripped:
                    pseudo_lines.append(stripped.split('(')[0] + '(...)')
                else:
                    pseudo_lines.append(stripped[:60] + ('...' if len(stripped) > 60 else ''))
        
        block.code_content = '\n'.join(pseudo_lines) if pseudo_lines else '// Simplified'
        block.suggestion_note = 'Converted to pseudocode'
        return block
    
    return block
