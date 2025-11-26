'use client';

import { useState, useCallback, useEffect } from 'react';
import UploadZone from '@/components/UploadZone';
import BlockStream from '@/components/BlockStream';
import GlobalControls from '@/components/GlobalControls';
import OverflowAlert from '@/components/OverflowAlert';
import { cheatsheetApi } from '@/lib/api';
import type { 
  CheatsheetProject, 
  ConcisenessLevel, 
  ContentBlock, 
  CheatsheetConfig,
  OverflowAnalysis,
  CompressionActionRequest
} from '@/types';
import { AlertCircle, CheckCircle, AlertTriangle } from 'lucide-react';

export default function Home() {
  const [project, setProject] = useState<CheatsheetProject | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  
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

  const handleUpload = useCallback(async (file: File, concisenessLevel: ConcisenessLevel) => {
    setIsLoading(true);
    setError(null);
    setUploadedFile(file);

    try {
      // Use the real parse endpoint
      const result = await cheatsheetApi.parsePDF(file, concisenessLevel);
      setProject(result);
      // Analyze overflow after successful parse
      await analyzeProjectOverflow(result);
    } catch (err: any) {
      console.error('Failed to parse PDF:', err);
      setError(err.response?.data?.detail || err.message || 'Failed to parse PDF');
    } finally {
      setIsLoading(false);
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
    // Re-analyze overflow after deletion
    await analyzeProjectOverflow(updatedProject);
  }, [project, analyzeProjectOverflow]);

  const handleApplyCompression = useCallback(async (actions: CompressionActionRequest[]) => {
    if (!project) return;
    
    setIsApplyingCompression(true);
    try {
      const updatedProject = await cheatsheetApi.applyCompression(project, actions);
      setProject(updatedProject);
      setShowOverflowAlert(false);
      // Re-analyze after compression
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
  const [exportError, setExportError] = useState<string | null>(null);

  const handleExport = useCallback(async () => {
    if (!project) return;
    
    setIsExporting(true);
    setExportError(null);
    
    try {
      const pdfBlob = await cheatsheetApi.exportPDF(project);
      
      // Create download link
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
      const errorMsg = err.response?.data?.detail || err.message || 'Failed to export PDF';
      setExportError(errorMsg);
      alert(`Export failed: ${errorMsg}`);
    } finally {
      setIsExporting(false);
    }
  }, [project]);

  // Initial upload state
  if (!project && !isLoading && !error) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <UploadZone onUpload={handleUpload} isLoading={isLoading} />
      </main>
    );
  }

  // Loading state
  if (isLoading) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <UploadZone onUpload={handleUpload} isLoading={isLoading} />
      </main>
    );
  }

  // Error state
  if (error && !project) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="w-full max-w-2xl">
          <div className="bg-red-50 border border-red-200 rounded-lg p-6 mb-6">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-6 h-6 text-red-500 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <h3 className="font-semibold text-red-800 mb-2">Upload Failed</h3>
                <p className="text-red-700 text-sm mb-4">{error}</p>
                <button
                  onClick={() => {
                    setError(null);
                    setUploadedFile(null);
                  }}
                  className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded text-sm"
                >
                  Try Again
                </button>
              </div>
            </div>
          </div>
          <UploadZone onUpload={handleUpload} isLoading={false} />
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

      {/* Header with title */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-4 px-6">
        <div className="container mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">{project?.title || 'Cheatsheet'}</h1>
            {uploadedFile && (
              <p className="text-sm text-blue-100 mt-1">
                Source: {uploadedFile.name}
              </p>
            )}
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
      {project && (
        <GlobalControls
          config={project.config}
          onConfigChange={handleConfigChange}
          onExport={handleExport}
          isExporting={isExporting}
          abbreviations={project.abbreviation_map}
        />
      )}

      {/* Success message */}
      {project && (
        <div className="bg-green-50 border-b border-green-200 py-3 px-6">
          <div className="container mx-auto flex items-center gap-2 text-green-800">
            <CheckCircle className="w-5 h-5" />
            <span className="text-sm">
              Successfully parsed {project.blocks.length} knowledge blocks from your PDF!
            </span>
          </div>
        </div>
      )}

      {/* Main content area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left: PDF Viewer (placeholder for now) */}
        <div className="w-1/2 bg-gray-200 border-r overflow-y-auto">
          <div className="h-full flex items-center justify-center text-gray-500">
            <div className="text-center">
              <p className="text-lg font-medium mb-2">PDF Viewer</p>
              <p className="text-sm">Will be implemented with react-pdf</p>
            </div>
          </div>
        </div>

        {/* Right: Block Editor */}
        <div className="w-1/2 bg-white overflow-y-auto">
          {project && (
            <BlockStream
              blocks={project.blocks}
              onBlockDelete={handleBlockDelete}
            />
          )}
        </div>
      </div>

      {/* Abbreviations Footer */}
      {project && Object.keys(project.abbreviation_map).length > 0 && (
        <div className="border-t bg-gray-50 py-3 px-6">
          <div className="container mx-auto">
            <div className="text-sm">
              <span className="font-semibold text-gray-700">Abbreviations: </span>
              <span className="text-gray-600">
                {Object.entries(project.abbreviation_map)
                  .map(([full, abbr]) => `${abbr} = ${full}`)
                  .join(' • ')}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
