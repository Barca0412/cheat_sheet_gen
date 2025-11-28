'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import MultiUploadZone, { UploadedFiles } from '@/components/MultiUploadZone';
import A4Preview from '@/components/A4Preview';
import GlobalControls from '@/components/GlobalControls';
import OverflowAlert from '@/components/OverflowAlert';
import ProcessingDashboard from '@/components/ProcessingDashboard';
import { SettingsModal, SettingsButton, getStoredSettings, type APISettings } from '@/components/SettingsModal';
import { cheatsheetApi } from '@/lib/api';
import type { 
  CheatsheetProject, 
  ContentBlock,
  ConcisenessLevel,
  PDFParser,
  CheatsheetConfig,
  OverflowAnalysis,
  CompressionActionRequest
} from '@/types';
import type {
  AgentType,
  ProcessingStats,
  FileStatus,
  GhostBlock,
  StreamEvent
} from '@/types/streaming';
import { AlertCircle, CheckCircle, AlertTriangle, ArrowLeft, Plus } from 'lucide-react';
import Image from 'next/image';
import AddFilesModal from '@/components/AddFilesModal';

export default function Home() {
  const [project, setProject] = useState<CheatsheetProject | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadedFileNames, setUploadedFileNames] = useState<string[]>([]);
  const [showSettings, setShowSettings] = useState(false);
  const [apiSettings, setApiSettings] = useState<APISettings | null>(null);
  const [showAddFilesModal, setShowAddFilesModal] = useState(false);

  // Load settings on mount
  useEffect(() => {
    setApiSettings(getStoredSettings());
  }, []);
  
  // Streaming dashboard state
  const [activeAgent, setActiveAgent] = useState<AgentType | null>(null);
  const [streamStats, setStreamStats] = useState<ProcessingStats>({
    pages_scanned: 0,
    formulas_detected: 0,
    chunks_embedded: 0,
    blocks_generated: 0,
    exam_refs: 0,
  });
  const [streamLogs, setStreamLogs] = useState<Array<{
    id: number;
    message: string;
    level: 'info' | 'success' | 'warning' | 'error';
    timestamp: Date;
  }>>([]);
  const [fileStatuses, setFileStatuses] = useState<FileStatus[]>([]);
  const [ghostBlocks, setGhostBlocks] = useState<GhostBlock[]>([]);
  const logIdRef = useRef(0);
  
  // Overflow management state
  const [overflowAnalysis, setOverflowAnalysis] = useState<OverflowAnalysis | null>(null);
  const [showOverflowAlert, setShowOverflowAlert] = useState(false);
  const [isApplyingCompression, setIsApplyingCompression] = useState(false);

  // Analyze overflow whenever project changes
  const analyzeProjectOverflow = useCallback(async (proj: CheatsheetProject) => {
    try {
      const analysis = await cheatsheetApi.analyzeOverflow(proj);
      setOverflowAnalysis(analysis);
      if (analysis.is_overflowing) {
        setShowOverflowAlert(true);
      }
    } catch (err) {
      console.error('Failed to analyze overflow:', err);
    }
  }, []);

  // Stream event handler
  const handleStreamEvent = useCallback((event: StreamEvent) => {
    switch (event.type) {
      case 'log':
        setStreamLogs(prev => [...prev, {
          id: logIdRef.current++,
          message: event.message,
          level: event.level,
          timestamp: new Date(),
        }]);
        break;
      
      case 'phase':
        if (event.status === 'started') {
          setActiveAgent(event.agent);
        } else if (event.status === 'completed') {
          // Agent completed, will be set to next or null
        }
        break;
      
      case 'stat_update':
        setStreamStats(prev => ({
          ...prev,
          [event.key]: event.value,
        }));
        break;
      
      case 'file_progress':
        setFileStatuses(prev => {
          const existing = prev.find(f => f.filename === event.filename);
          if (existing) {
            return prev.map(f => 
              f.filename === event.filename 
                ? { ...f, ...event }
                : f
            );
          } else {
            return [...prev, event];
          }
        });
        break;
      
      case 'block_preview':
        setGhostBlocks(prev => [...prev, {
          id: `ghost-${Date.now()}-${prev.length}`,
          block_type: event.block_type,
          title: event.title,
          priority: event.priority,
        }]);
        break;
      
      case 'error':
        setError(event.message);
        break;
      
      case 'result':
        // Final result handled by the API call return value
        break;
    }
  }, []);

  // Main upload handler - now using streaming
  const handleStartAnalysis = useCallback(async (files: UploadedFiles, concisenessLevel: ConcisenessLevel, pdfParser: PDFParser) => {
    // Collect all file names
    const allNames = [
      ...files.slides.map(f => f.name),
      ...files.exams.map(f => f.name),
      ...files.notes.map(f => f.name),
    ];
    setUploadedFileNames(allNames);
    
    // Reset streaming state
    setIsProcessing(true);
    setError(null);
    setActiveAgent(null);
    setStreamStats({
      pages_scanned: 0,
      formulas_detected: 0,
      chunks_embedded: 0,
      blocks_generated: 0,
      exam_refs: 0,
    });
    setStreamLogs([]);
    setFileStatuses([]);
    setGhostBlocks([]);
    logIdRef.current = 0;

    // Initialize file statuses as pending
    const initialStatuses: FileStatus[] = [
      ...files.slides.map(f => ({ filename: f.name, source_type: 'slides' as const, status: 'pending' as const, pages: 0, formulas: 0 })),
      ...files.exams.map(f => ({ filename: f.name, source_type: 'exams' as const, status: 'pending' as const, pages: 0, formulas: 0 })),
      ...files.notes.map(f => ({ filename: f.name, source_type: 'notes' as const, status: 'pending' as const, pages: 0, formulas: 0 })),
    ];
    setFileStatuses(initialStatuses);

    try {
      // Use streaming API
      const result = await cheatsheetApi.parseMultiPDFsStream(
        files,
        concisenessLevel,
        handleStreamEvent,
        true, // useRag
        pdfParser
      );
      
      if (result) {
        // Small delay to show completion state
        await new Promise(r => setTimeout(r, 500));
        setActiveAgent(null);
        
        setProject(result);
        await analyzeProjectOverflow(result);
      } else {
        setError('No result received from processing');
      }
      
    } catch (err: any) {
      console.error('Failed to parse PDFs:', err);
      setError(err.message || 'Failed to process files');
    } finally {
      setIsProcessing(false);
    }
  }, [analyzeProjectOverflow, handleStreamEvent]);

  const handleBlockDelete = useCallback(async (blockId: string) => {
    if (!project) return;
    
    const updatedBlocks = project.blocks.filter(block => block.id !== blockId);
    const updatedProject = {
      ...project,
      blocks: updatedBlocks,
    };
    setProject(updatedProject);
    await analyzeProjectOverflow(updatedProject);
  }, [project, analyzeProjectOverflow]);

  const handleBlocksReorder = useCallback(async (reorderedBlocks: ContentBlock[]) => {
    if (!project) return;
    
    const updatedProject = {
      ...project,
      blocks: reorderedBlocks,
    };
    setProject(updatedProject);
    await analyzeProjectOverflow(updatedProject);
  }, [project, analyzeProjectOverflow]);

  // Handle new blocks from incremental upload (Supply Drop)
  const handleNewBlocks = useCallback((newBlocks: ContentBlock[]) => {
    if (!project) return;

    // Add new blocks with isNew flag
    const blocksWithFlag = newBlocks.map(b => ({ ...b, isNew: true }));
    
    const updatedProject = {
      ...project,
      blocks: [...project.blocks, ...blocksWithFlag],
    };
    setProject(updatedProject);
    analyzeProjectOverflow(updatedProject);

    // Remove isNew flag after animation completes (5 seconds)
    setTimeout(() => {
      setProject(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          blocks: prev.blocks.map(b => ({ ...b, isNew: false })),
        };
      });
    }, 5000);
  }, [project, analyzeProjectOverflow]);

  const handleApplyCompression = useCallback(async (actions: CompressionActionRequest[]) => {
    if (!project) return;
    
    setIsApplyingCompression(true);
    try {
      const updatedProject = await cheatsheetApi.applyCompression(project, actions);
      setProject(updatedProject);
      setShowOverflowAlert(false);
      await analyzeProjectOverflow(updatedProject);
    } catch (err) {
      console.error('Failed to apply compression:', err);
    } finally {
      setIsApplyingCompression(false);
    }
  }, [project, analyzeProjectOverflow]);

  const handleConfigChange = useCallback((configUpdate: Partial<CheatsheetConfig>) => {
    if (!project) return;
    
    setProject({
      ...project,
      config: {
        ...project.config,
        ...configUpdate,
      },
    });
  }, [project]);

  const [isExporting, setIsExporting] = useState(false);

  const handleExport = useCallback(async () => {
    if (!project) return;
    
    setIsExporting(true);
    
    try {
      const pdfBlob = await cheatsheetApi.exportPDF(project);
      
      const url = URL.createObjectURL(pdfBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${project.title.replace(/[^a-zA-Z0-9]/g, '_')}_cheatsheet.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err: any) {
      console.error('Export failed:', err);
      alert(`Export failed: ${err.response?.data?.detail || err.message}`);
    } finally {
      setIsExporting(false);
    }
  }, [project]);

  const handleDownloadLatex = useCallback(async () => {
    if (!project) return;
    
    try {
      const latex = await cheatsheetApi.previewLatex(project);
      const blob = new Blob([latex], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${project.title.replace(/[^a-zA-Z0-9]/g, '_')}.tex`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err: any) {
      console.error('Download LaTeX failed:', err);
      alert('Failed to download LaTeX');
    }
  }, [project]);

  const handleOpenOverleaf = useCallback(async () => {
    if (!project) return;
    
    try {
      const latex = await cheatsheetApi.previewLatex(project);
      const base64 = btoa(unescape(encodeURIComponent(latex)));
      const overleafUrl = `https://www.overleaf.com/docs?snip_uri=data:application/x-tex;base64,${base64}`;
      window.open(overleafUrl, '_blank');
    } catch (err: any) {
      console.error('Open Overleaf failed:', err);
      alert('Failed to open in Overleaf');
    }
  }, [project]);

  const handleReset = useCallback(() => {
    setProject(null);
    setError(null);
    setUploadedFileNames([]);
    setOverflowAnalysis(null);
    setActiveAgent(null);
    setStreamStats({
      pages_scanned: 0,
      formulas_detected: 0,
      chunks_embedded: 0,
      blocks_generated: 0,
      exam_refs: 0,
    });
    setStreamLogs([]);
    setFileStatuses([]);
    setGhostBlocks([]);
  }, []);

  // Processing overlay - now using streaming dashboard
  if (isProcessing) {
    return (
      <ProcessingDashboard
        activeAgent={activeAgent}
        stats={streamStats}
        logs={streamLogs}
        files={fileStatuses}
        ghostBlocks={ghostBlocks}
        error={error}
      />
    );
  }

  // Upload screen
  if (!project) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        {/* Settings Button */}
        <SettingsButton onClick={() => setShowSettings(true)} />
        
        {/* Settings Modal */}
        <SettingsModal
          isOpen={showSettings}
          onClose={() => setShowSettings(false)}
          onSave={setApiSettings}
        />

        {error && (
          <div className="fixed top-4 left-1/2 -translate-x-1/2 bg-red-500 text-white px-6 py-3 rounded-lg shadow-lg flex items-center gap-3 z-50">
            <AlertCircle className="w-5 h-5" />
            <span>{error}</span>
            <button onClick={() => setError(null)} className="ml-2 hover:opacity-80">×</button>
          </div>
        )}
        <div className="flex flex-col items-center gap-6">
          <Image
            src="/logo_cheat_sheet_gen.png"
            alt="Cheat Sheet Generator Logo"
            width={240}
            height={240}
            className="drop-shadow-lg"
            priority
          />
          <MultiUploadZone onStartAnalysis={handleStartAnalysis} />
        </div>
      </main>
    );
  }

  // Main editor view
  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">
      {/* Overflow Alert Modal */}
      {showOverflowAlert && overflowAnalysis && (
        <OverflowAlert
          analysis={overflowAnalysis}
          onApply={handleApplyCompression}
          onDismiss={() => setShowOverflowAlert(false)}
          isApplying={isApplyingCompression}
        />
      )}

      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-4 px-6">
        <div className="container mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={handleReset}
              className="flex items-center gap-1 text-blue-100 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="text-sm">New</span>
            </button>
            <div>
              <h1 className="text-2xl font-bold">{project.title}</h1>
              <p className="text-sm text-blue-100">
                {uploadedFileNames.length} source file{uploadedFileNames.length !== 1 ? 's' : ''}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {/* Add Material Button */}
            <button
              onClick={() => setShowAddFilesModal(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-medium transition-colors shadow-lg"
            >
              <Plus className="w-4 h-4" />
              <span>Add Material</span>
            </button>

            {/* Overflow indicator */}
            {overflowAnalysis && (
              <button
                onClick={() => setShowOverflowAlert(true)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  overflowAnalysis.is_overflowing
                    ? 'bg-red-500/20 text-red-100 hover:bg-red-500/30'
                    : 'bg-green-500/20 text-green-100 hover:bg-green-500/30'
                }`}
              >
                {overflowAnalysis.is_overflowing ? (
                  <>
                    <AlertTriangle className="w-4 h-4" />
                    {overflowAnalysis.overflow_percentage.toFixed(0)}% Over
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4" />
                    {((overflowAnalysis.total_estimated_height / overflowAnalysis.capacity) * 100).toFixed(0)}% Used
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Global Controls */}
      <GlobalControls
        config={project.config}
        onConfigChange={handleConfigChange}
        onExport={handleExport}
        onOpenOverleaf={handleOpenOverleaf}
        onDownloadLatex={handleDownloadLatex}
        isExporting={isExporting}
        abbreviations={project.abbreviation_map}
      />

      {/* Success message */}
      <div className="bg-green-50 border-b border-green-200 py-3 px-6">
        <div className="container mx-auto flex items-center gap-2 text-green-800">
          <CheckCircle className="w-5 h-5" />
          <span className="text-sm">
            Successfully created {project.blocks.length} knowledge blocks from {uploadedFileNames.length} file{uploadedFileNames.length !== 1 ? 's' : ''}!
          </span>
        </div>
      </div>

      {/* Main content area - A4 Preview */}
      <div className="flex-1 overflow-hidden">
        <A4Preview
          blocks={project.blocks}
          columns={project.config.layout_columns}
          fontSize={project.config.font_size}
          onBlockDelete={handleBlockDelete}
          onBlocksReorder={handleBlocksReorder}
          abbreviations={project.abbreviation_map}
        />
      </div>

      {/* Add Files Modal (Supply Drop) */}
      <AddFilesModal
        isOpen={showAddFilesModal}
        onClose={() => setShowAddFilesModal(false)}
        projectId={project.project_id}
        existingBlockTitles={project.blocks.map(b => b.title || '').filter(Boolean)}
        concisenessLevel={project.config.conciseness_level}
        onNewBlocks={handleNewBlocks}
      />
    </div>
  );
}
