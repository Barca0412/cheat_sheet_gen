'use client';

import { useCallback, useState } from 'react';
import { Upload, Loader2 } from 'lucide-react';
import type { ConcisenessLevel } from '@/types';

interface UploadZoneProps {
  onUpload: (file: File, concisenessLevel: ConcisenessLevel) => void;
  isLoading: boolean;
}

export default function UploadZone({ onUpload, isLoading }: UploadZoneProps) {
  const [dragActive, setDragActive] = useState(false);
  const [concisenessLevel, setConcisenessLevel] = useState<ConcisenessLevel>('telegraphic');

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.type === 'application/pdf') {
        onUpload(file, concisenessLevel);
      } else {
        alert('Please upload a PDF file');
      }
    }
  }, [onUpload, concisenessLevel]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.type === 'application/pdf') {
        onUpload(file, concisenessLevel);
      } else {
        alert('Please upload a PDF file');
      }
    }
  }, [onUpload, concisenessLevel]);

  return (
    <div className="w-full max-w-2xl mx-auto p-8">
      <div className="mb-6">
        <h1 className="text-4xl font-bold text-center mb-2">
          Exam God Cheatsheet Generator
        </h1>
        <p className="text-center text-gray-600">
          Upload your study materials and let AI create a high-density cheatsheet
        </p>
      </div>

      {/* Conciseness Level Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium mb-2">
          Conciseness Level
        </label>
        <div className="flex gap-4">
          <button
            onClick={() => setConcisenessLevel('verbose')}
            disabled={isLoading}
            className={`flex-1 py-3 px-4 rounded-lg border-2 transition-all ${
              concisenessLevel === 'verbose'
                ? 'border-blue-500 bg-blue-50 text-blue-700'
                : 'border-gray-300 hover:border-gray-400'
            } ${isLoading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
          >
            <div className="font-semibold">Verbose</div>
            <div className="text-xs mt-1">Preserve details, complete sentences</div>
          </button>
          <button
            onClick={() => setConcisenessLevel('telegraphic')}
            disabled={isLoading}
            className={`flex-1 py-3 px-4 rounded-lg border-2 transition-all ${
              concisenessLevel === 'telegraphic'
                ? 'border-blue-500 bg-blue-50 text-blue-700'
                : 'border-gray-300 hover:border-gray-400'
            } ${isLoading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
          >
            <div className="font-semibold">Telegraphic</div>
            <div className="text-xs mt-1">Extreme compression, abbreviations</div>
          </button>
        </div>
      </div>

      {/* Upload Zone */}
      <form
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        className="relative"
      >
        <input
          type="file"
          id="file-upload"
          accept=".pdf"
          onChange={handleChange}
          disabled={isLoading}
          className="hidden"
        />
        <label
          htmlFor="file-upload"
          className={`flex flex-col items-center justify-center w-full h-64 border-2 border-dashed rounded-lg cursor-pointer transition-all ${
            dragActive
              ? 'border-blue-500 bg-blue-50'
              : 'border-gray-300 hover:border-gray-400 bg-gray-50 hover:bg-gray-100'
          } ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
        >
          {isLoading ? (
            <div className="flex flex-col items-center">
              <Loader2 className="w-16 h-16 text-blue-500 animate-spin mb-4" />
              <p className="text-lg font-medium text-gray-700">AI is processing your PDF...</p>
              <p className="text-sm text-gray-500 mt-2">
                This usually takes 1-3 minutes depending on file size
              </p>
              <p className="text-xs text-gray-400 mt-1">
                Please wait, do not refresh the page
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <Upload className="w-16 h-16 text-gray-400 mb-4" />
              <p className="text-lg font-medium text-gray-700">
                Drop your PDF here or click to browse
              </p>
              <p className="text-sm text-gray-500 mt-2">
                PDF files only • Max 50MB
              </p>
            </div>
          )}
        </label>
      </form>

      {/* Info */}
      <div className="mt-6 text-sm text-gray-600 space-y-2">
        <p>✨ AI will automatically:</p>
        <ul className="list-disc list-inside ml-4 space-y-1">
          <li>Extract and structure content into knowledge blocks</li>
          <li>Detect code snippets, tables, equations, and lists</li>
          <li>Prioritize information by importance</li>
          <li>Create abbreviations for common terms</li>
        </ul>
      </div>
    </div>
  );
}
