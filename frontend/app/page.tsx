'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import MultiUploadZone, { UploadedFiles } from '@/components/MultiUploadZone';
import A4Preview from '@/components/A4Preview';
import GlobalControls from '@/components/GlobalControls';
import OverflowAlert from '@/components/OverflowAlert';
import AgentProcessingLog, { ProcessingStage } from '@/components/AgentProcessingLog';
import { SettingsModal, SettingsButton, getStoredSettings, type APISettings } from '@/components/SettingsModal';
import { cheatsheetApi } from '@/lib/api';
import type { 
  CheatsheetProject, 
  ContentBlock,
  ConcisenessLevel, 
  CheatsheetConfig,
  OverflowAnalysis,
  CompressionActionRequest
} from '@/types';
import { AlertCircle, CheckCircle, AlertTriangle, ArrowLeft } from 'lucide-react';

export default function Home() {
  const [project, setProject] = useState<CheatsheetProject | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadedFileNames, setUploadedFileNames] = useState<string[]>([]);
  const [showSettings, setShowSettings] = useState(false);
  const [apiSettings, setApiSettings] = useState<APISettings | null>(null);

  // Load settings on mount
  useEffect(() => {
    setApiSettings(getStoredSettings());
  }, []);
  
  // Processing stage for visualization
  const [processingStage, setProcessingStage] = useState<ProcessingStage>('uploading');
  const [processingProgress, setProcessingProgress] = useState(0);
  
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

  // Main upload handler
  const handleStartAnalysis = useCallback(async (files: UploadedFiles, concisenessLevel: ConcisenessLevel) => {
    // Collect all file names
    const allNames = [
      ...files.slides.map(f => f.name),
      ...files.exams.map(f => f.name),
      ...files.notes.map(f => f.name),
    ];
    setUploadedFileNames(allNames);
    
    setIsProcessing(true);
    setError(null);
    setProcessingStage('uploading');
    setProcessingProgress(5);

    try {
      // Simulate stage progression
      await new Promise(r => setTimeout(r, 500));
      setProcessingStage('extracting');
      setProcessingProgress(15);
      
      await new Promise(r => setTimeout(r, 1000));
      setProcessingStage('analyzing');
      setProcessingProgress(30);
      
      // Start progress simulation during LLM call
      const progressInterval = setInterval(() => {
        setProcessingProgress(p => Math.min(p + 2, 85));
      }, 2000);
      
      // Call API
      const result = await cheatsheetApi.parseMultiPDFs(files, concisenessLevel);
      
      clearInterval(progressInterval);
      setProcessingStage('structuring');
      setProcessingProgress(90);
      
      await new Promise(r => setTimeout(r, 500));
      setProcessingStage('finalizing');
      setProcessingProgress(95);
      
      await new Promise(r => setTimeout(r, 500));
      setProcessingStage('complete');
      setProcessingProgress(100);
      
      // Wait a moment to show completion
      await new Promise(r => setTimeout(r, 1000));
      
      setProject(result);
      await analyzeProjectOverflow(result);
      
    } catch (err: any) {
      console.error('Failed to parse PDFs:', err);
      setProcessingStage('error');
      setError(err.response?.data?.detail || err.message || 'Failed to process files');
    } finally {
      setIsProcessing(false);
    }
  }, [analyzeProjectOverflow]);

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
    setProcessingStage('uploading');
    setProcessingProgress(0);
  }, []);

  // Processing overlay
  if (isProcessing) {
    return (
      <AgentProcessingLog
        stage={processingStage}
        fileNames={uploadedFileNames}
        progress={processingProgress}
        error={error || undefined}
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
        <MultiUploadZone onStartAnalysis={handleStartAnalysis} />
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
    </div>
  );
}
