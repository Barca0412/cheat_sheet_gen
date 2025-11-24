'use client';

import { useState, useCallback } from 'react';
import UploadZone from '@/components/UploadZone';
import BlockStream from '@/components/BlockStream';
import GlobalControls from '@/components/GlobalControls';
import { cheatsheetApi } from '@/lib/api';
import type { CheatsheetProject, ConcisenessLevel, ContentBlock, CheatsheetConfig } from '@/types';
import { AlertCircle, CheckCircle } from 'lucide-react';

export default function Home() {
  const [project, setProject] = useState<CheatsheetProject | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);

  const handleUpload = useCallback(async (file: File, concisenessLevel: ConcisenessLevel) => {
    setIsLoading(true);
    setError(null);
    setUploadedFile(file);

    try {
      // Use the real parse endpoint
      const result = await cheatsheetApi.parsePDF(file, concisenessLevel);
      setProject(result);
    } catch (err: any) {
      console.error('Failed to parse PDF:', err);
      setError(err.response?.data?.detail || err.message || 'Failed to parse PDF');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleBlockDelete = useCallback((blockId: string) => {
    if (!project) return;
    
    const updatedBlocks = project.blocks.filter(block => block.id !== blockId);
    setProject({
      ...project,
      blocks: updatedBlocks,
    });
  }, [project]);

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

  const handleExport = useCallback(() => {
    // TODO: Implement LaTeX compilation and PDF export
    alert('Export functionality will be implemented in Phase 4');
  }, []);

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
      {/* Header with title */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-4 px-6">
        <div className="container mx-auto">
          <h1 className="text-2xl font-bold">{project?.title || 'Cheatsheet'}</h1>
          {uploadedFile && (
            <p className="text-sm text-blue-100 mt-1">
              Source: {uploadedFile.name}
            </p>
          )}
        </div>
      </div>

      {/* Global Controls */}
      {project && (
        <GlobalControls
          config={project.config}
          onConfigChange={handleConfigChange}
          onExport={handleExport}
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
