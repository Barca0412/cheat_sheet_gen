"""
LaTeX Renderer Module

Renders CheatsheetProject to PDF via LaTeX compilation.
Uses Jinja2 for template injection and XeLaTeX for compilation.
"""

import os
import re
import subprocess
import tempfile
import shutil
from pathlib import Path
from typing import Optional
from jinja2 import Environment, FileSystemLoader, select_autoescape

from app.models import CheatsheetProject


# LaTeX special characters that need escaping
LATEX_SPECIAL_CHARS = {
    '&': r'\&',
    '%': r'\%',
    '$': r'\$',
    '#': r'\#',
    '_': r'\_',
    '{': r'\{',
    '}': r'\}',
    '~': r'\textasciitilde{}',
    '^': r'\textasciicircum{}',
    '\\': r'\textbackslash{}',
    '<': r'\textless{}',
    '>': r'\textgreater{}',
}


def latex_escape(text: str) -> str:
    """
    Escape special LaTeX characters in text.
    Preserves already escaped sequences and markdown-style formatting.
    """
    if not text:
        return ''
    
    result = []
    i = 0
    while i < len(text):
        char = text[i]
        
        # Skip already escaped characters
        if char == '\\' and i + 1 < len(text):
            next_char = text[i + 1]
            if next_char in LATEX_SPECIAL_CHARS or next_char == '\\':
                result.append(text[i:i+2])
                i += 2
                continue
        
        # Escape special characters
        if char in LATEX_SPECIAL_CHARS:
            result.append(LATEX_SPECIAL_CHARS[char])
        else:
            result.append(char)
        i += 1
    
    return ''.join(result)


def markdown_to_latex(text: str) -> str:
    """
    Convert simple markdown formatting to LaTeX.
    Supports: **bold**, *italic*, `code`
    Note: Expects text to already be LaTeX-escaped.
    """
    if not text:
        return ''
    
    # Bold: **text** or __text__
    text = re.sub(r'\*\*(.+?)\*\*', r'\\textbf{\1}', text)
    text = re.sub(r'__(.+?)__', r'\\textbf{\1}', text)
    
    # Italic: *text* or _text_ (not preceded/followed by *)
    text = re.sub(r'(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)', r'\\textit{\1}', text)
    text = re.sub(r'(?<!_)_(?!_)(.+?)(?<!_)_(?!_)', r'\\textit{\1}', text)
    
    # Inline code: `code`
    text = re.sub(r'`(.+?)`', r'\\texttt{\1}', text)
    
    # Line breaks
    text = text.replace('\n\n', '\n\\par\n')
    
    return text


def get_template_path() -> Path:
    """Get the path to the LaTeX template directory."""
    return Path(__file__).parent.parent / 'templates'


def create_jinja_env() -> Environment:
    """Create Jinja2 environment with custom filters."""
    template_path = get_template_path()
    
    env = Environment(
        loader=FileSystemLoader(str(template_path)),
        autoescape=False,  # Don't HTML escape, we handle LaTeX escaping
        block_start_string='{%',
        block_end_string='%}',
        variable_start_string='{{',
        variable_end_string='}}',
        comment_start_string='{#',
        comment_end_string='#}',
    )
    
    # Add custom filters
    env.filters['latex_escape'] = latex_escape
    env.filters['md_to_latex'] = markdown_to_latex
    env.filters['latex_markdown'] = markdown_to_latex  # alias for template
    
    return env


def render_latex(project: CheatsheetProject) -> str:
    """
    Render CheatsheetProject to LaTeX source code.
    
    Args:
        project: The cheatsheet project to render
        
    Returns:
        LaTeX source code as string
    """
    env = create_jinja_env()
    template = env.get_template('cheatsheet.tex.j2')
    
    # Prepare template context
    context = {
        'title': project.title,
        'config': project.config,
        'blocks': project.blocks,
        'abbreviation_map': project.abbreviation_map,
    }
    
    return template.render(**context)


# Common XeLaTeX installation paths
XELATEX_PATHS = [
    'xelatex',  # In PATH
    '/Library/TeX/texbin/xelatex',  # macOS MacTeX
    '/usr/local/texlive/2024/bin/universal-darwin/xelatex',  # macOS TeX Live
    '/usr/local/texlive/2023/bin/universal-darwin/xelatex',
    '/usr/bin/xelatex',  # Linux
    '/usr/local/bin/xelatex',
]


def find_xelatex() -> Optional[str]:
    """Find XeLaTeX executable path."""
    for path in XELATEX_PATHS:
        try:
            result = subprocess.run(
                [path, '--version'],
                capture_output=True,
                timeout=5
            )
            if result.returncode == 0:
                return path
        except (subprocess.TimeoutExpired, FileNotFoundError, PermissionError):
            continue
    return None


def check_xelatex_available() -> bool:
    """Check if XeLaTeX is available on the system."""
    return find_xelatex() is not None


def compile_pdf(
    project: CheatsheetProject,
    output_path: Optional[str] = None
) -> bytes:
    """
    Compile CheatsheetProject to PDF.
    
    Args:
        project: The cheatsheet project to compile
        output_path: Optional path to save the PDF file
        
    Returns:
        PDF file content as bytes
        
    Raises:
        RuntimeError: If XeLaTeX is not available or compilation fails
    """
    xelatex_path = find_xelatex()
    if not xelatex_path:
        raise RuntimeError(
            "XeLaTeX is not installed or not in PATH. "
            "Please install TeX Live: brew install --cask mactex (macOS) "
            "or apt-get install texlive-xetex (Ubuntu)"
        )
    
    # Create temporary directory for compilation
    with tempfile.TemporaryDirectory() as tmpdir:
        tex_path = Path(tmpdir) / 'cheatsheet.tex'
        pdf_path = Path(tmpdir) / 'cheatsheet.pdf'
        
        # Render and write LaTeX source
        latex_source = render_latex(project)
        tex_path.write_text(latex_source, encoding='utf-8')
        
        # Run XeLaTeX twice (for proper cross-references)
        for run in range(2):
            result = subprocess.run(
                [
                    xelatex_path,
                    '-interaction=nonstopmode',
                    '-output-directory=' + tmpdir,
                    str(tex_path)
                ],
                capture_output=True,
                timeout=60,
                cwd=tmpdir
            )
            
            if result.returncode != 0 and run == 1:
                # Log compilation errors on final run
                log_path = Path(tmpdir) / 'cheatsheet.log'
                if log_path.exists():
                    log_content = log_path.read_text()
                    # Extract error lines
                    errors = [l for l in log_content.split('\n') if l.startswith('!')]
                    error_msg = '\n'.join(errors[:5]) if errors else result.stderr.decode()
                else:
                    error_msg = result.stderr.decode()
                
                raise RuntimeError(f"LaTeX compilation failed:\n{error_msg}")
        
        # Read compiled PDF
        if not pdf_path.exists():
            raise RuntimeError("PDF file was not generated")
        
        pdf_bytes = pdf_path.read_bytes()
        
        # Optionally save to output path
        if output_path:
            shutil.copy(pdf_path, output_path)
        
        return pdf_bytes


def render_preview_latex(project: CheatsheetProject) -> str:
    """
    Render LaTeX source for preview (without compilation).
    Useful for debugging or showing users the generated LaTeX.
    
    Args:
        project: The cheatsheet project to render
        
    Returns:
        LaTeX source code as string
    """
    return render_latex(project)
