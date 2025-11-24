// TypeScript types matching backend Pydantic models

export type BlockType = "text" | "code" | "table" | "equation" | "list";
export type Priority = "high" | "medium" | "low";
export type ConcisenessLevel = "verbose" | "telegraphic";
export type LayoutColumns = 2 | 3 | 4;
export type FontSize = "small" | "medium" | "large";

export interface ContentBlock {
  id: string;
  type: BlockType;
  title?: string;
  priority: Priority;
  
  // For 'text' type
  content_markdown?: string;
  
  // For 'code' type
  code_language?: string;
  code_content?: string;
  
  // For 'table' type
  table_headers?: string[];
  table_rows?: string[][];
  
  // For 'equation' type
  latex_equation?: string;
  
  // For 'list' type
  list_items?: string[];
  
  // UI State
  is_flagged_for_deletion: boolean;
  suggestion_note?: string;
}

export interface CheatsheetConfig {
  layout_columns: LayoutColumns;
  font_size: FontSize;
  conciseness_level: ConcisenessLevel;
}

export interface CheatsheetProject {
  project_id: string;
  title: string;
  config: CheatsheetConfig;
  blocks: ContentBlock[];
  abbreviation_map: Record<string, string>;
}

export interface ParseRequest {
  file: File;
  conciseness_level: ConcisenessLevel;
}

export interface HealthResponse {
  status: string;
  components: {
    api: string;
    llm_configured: boolean;
    model: string;
  };
}
