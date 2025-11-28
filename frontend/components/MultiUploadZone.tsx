'use client';

import { useCallback, useState } from 'react';
import { Presentation, FileText, BookOpen, X, Upload, Sparkles } from 'lucide-react';
import type { ConcisenessLevel, PDFParser } from '@/types';

export interface UploadedFiles {
  slides: File[];
  exams: File[];
  notes: File[];
}

interface MultiUploadZoneProps {
  onStartAnalysis: (files: UploadedFiles, concisenessLevel: ConcisenessLevel, pdfParser: PDFParser) => void;
  disabled?: boolean;
}

interface CategoryCardProps {
  title: string;
  description: string;
  icon: React.ReactNode;
  files: File[];
  onFilesAdd: (files: File[]) => void;
  onFileRemove: (index: number) => void;
  accentColor: string;
}

function CategoryCard({
  title,
  description,
  icon,
  files,
  onFilesAdd,
  onFileRemove,
  accentColor,
}: CategoryCardProps) {
  const [dragActive, setDragActive] = useState(false);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setDragActive(false);

      const droppedFiles = Array.from(e.dataTransfer.files).filter(
        (f) => f.type === 'application/pdf'
      );
      if (droppedFiles.length > 0) {
        onFilesAdd(droppedFiles);
      }
    },
    [onFilesAdd]
  );

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files) {
        const selectedFiles = Array.from(e.target.files).filter(
          (f) => f.type === 'application/pdf'
        );
        if (selectedFiles.length > 0) {
          onFilesAdd(selectedFiles);
        }
      }
      e.target.value = '';
    },
    [onFilesAdd]
  );

  const inputId = `upload-${title.replace(/\s/g, '-').toLowerCase()}`;

  return (
    <div
      className={`relative flex flex-col rounded-xl border-2 transition-all ${
        dragActive
          ? `border-${accentColor}-500 bg-${accentColor}-50`
          : 'border-gray-200 bg-white hover:border-gray-300'
      }`}
      onDragEnter={handleDrag}
      onDragLeave={handleDrag}
      onDragOver={handleDrag}
      onDrop={handleDrop}
    >
      <input
        type="file"
        id={inputId}
        accept=".pdf"
        multiple
        onChange={handleChange}
        className="hidden"
      />

      {/* Header */}
      <label
        htmlFor={inputId}
        className="flex flex-col items-center p-6 cursor-pointer"
      >
        <div
          className={`w-14 h-14 rounded-full flex items-center justify-center mb-3 ${
            files.length > 0 ? `bg-${accentColor}-100` : 'bg-gray-100'
          }`}
        >
          <span className={files.length > 0 ? `text-${accentColor}-600` : 'text-gray-500'}>
            {icon}
          </span>
        </div>
        <h3 className="font-semibold text-gray-800 mb-1">{title}</h3>
        <p className="text-xs text-gray-500 text-center">{description}</p>
        {files.length === 0 && (
          <div className="mt-3 flex items-center gap-1 text-xs text-gray-400">
            <Upload className="w-3 h-3" />
            <span>Drop or click</span>
          </div>
        )}
      </label>

      {/* File List */}
      {files.length > 0 && (
        <div className="border-t px-4 py-3 space-y-2 max-h-40 overflow-y-auto">
          {files.map((file, idx) => (
            <div
              key={`${file.name}-${idx}`}
              className="flex items-center justify-between text-sm bg-gray-50 rounded px-2 py-1.5"
            >
              <span className="truncate flex-1 text-gray-700" title={file.name}>
                {file.name}
              </span>
              <button
                onClick={(e) => {
                  e.preventDefault();
                  onFileRemove(idx);
                }}
                className="ml-2 text-gray-400 hover:text-red-500 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* File Count Badge */}
      {files.length > 0 && (
        <div
          className={`absolute -top-2 -right-2 w-6 h-6 rounded-full bg-${accentColor}-500 text-white text-xs font-bold flex items-center justify-center`}
          style={{
            backgroundColor:
              accentColor === 'blue'
                ? '#3b82f6'
                : accentColor === 'amber'
                ? '#f59e0b'
                : '#10b981',
          }}
        >
          {files.length}
        </div>
      )}
    </div>
  );
}

export default function MultiUploadZone({
  onStartAnalysis,
  disabled = false,
}: MultiUploadZoneProps) {
  const [files, setFiles] = useState<UploadedFiles>({
    slides: [],
    exams: [],
    notes: [],
  });
  const [concisenessLevel, setConcisenessLevel] = useState<ConcisenessLevel>('telegraphic');
  const [pdfParser, setPdfParser] = useState<PDFParser>('paddle');

  const totalFiles = files.slides.length + files.exams.length + files.notes.length;
  const canStart = totalFiles > 0 && !disabled;

  const handleAddFiles = (category: keyof UploadedFiles) => (newFiles: File[]) => {
    setFiles((prev) => ({
      ...prev,
      [category]: [...prev[category], ...newFiles],
    }));
  };

  const handleRemoveFile = (category: keyof UploadedFiles) => (index: number) => {
    setFiles((prev) => ({
      ...prev,
      [category]: prev[category].filter((_, i) => i !== index),
    }));
  };

  const handleStart = () => {
    if (canStart) {
      onStartAnalysis(files, concisenessLevel, pdfParser);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto p-8">
      {/* Title */}
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold mb-2">Exam God Cheatsheet Generator</h1>
        <p className="text-gray-600">
          Upload your study materials and let AI create a high-density cheatsheet
        </p>
      </div>

      {/* Three Upload Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <CategoryCard
          title="Course Slides"
          description="Upload PPTs/PDFs from class"
          icon={<Presentation className="w-7 h-7" />}
          files={files.slides}
          onFilesAdd={handleAddFiles('slides')}
          onFileRemove={handleRemoveFile('slides')}
          accentColor="blue"
        />
        <CategoryCard
          title="Past Exams"
          description="Past papers for high-priority weighting"
          icon={<FileText className="w-7 h-7" />}
          files={files.exams}
          onFilesAdd={handleAddFiles('exams')}
          onFileRemove={handleRemoveFile('exams')}
          accentColor="amber"
        />
        <CategoryCard
          title="Personal Notes"
          description="Your own summaries or notes"
          icon={<BookOpen className="w-7 h-7" />}
          files={files.notes}
          onFilesAdd={handleAddFiles('notes')}
          onFileRemove={handleRemoveFile('notes')}
          accentColor="emerald"
        />
      </div>

      {/* Conciseness Level */}
      <div className="mb-6">
        <label className="block text-sm font-medium mb-2 text-center">
          Compression Level
        </label>
        <div className="flex gap-4 justify-center">
          <button
            onClick={() => setConcisenessLevel('verbose')}
            disabled={disabled}
            className={`py-2 px-6 rounded-lg border-2 transition-all ${
              concisenessLevel === 'verbose'
                ? 'border-blue-500 bg-blue-50 text-blue-700'
                : 'border-gray-300 hover:border-gray-400'
            } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <div className="font-semibold">Verbose</div>
            <div className="text-xs mt-0.5">Complete sentences</div>
          </button>
          <button
            onClick={() => setConcisenessLevel('telegraphic')}
            disabled={disabled}
            className={`py-2 px-6 rounded-lg border-2 transition-all ${
              concisenessLevel === 'telegraphic'
                ? 'border-blue-500 bg-blue-50 text-blue-700'
                : 'border-gray-300 hover:border-gray-400'
            } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <div className="font-semibold">Telegraphic</div>
            <div className="text-xs mt-0.5">Extreme compression</div>
          </button>
        </div>
      </div>

      {/* PDF Parser */}
      <div className="mb-6">
        <label className="block text-sm font-medium mb-2 text-center">
          PDF Parser
        </label>
        <div className="flex gap-4 justify-center">
          <button
            onClick={() => setPdfParser('paddle')}
            disabled={disabled}
            className={`py-2 px-6 rounded-lg border-2 transition-all ${
              pdfParser === 'paddle'
                ? 'border-blue-500 bg-blue-50 text-blue-700'
                : 'border-gray-300 hover:border-gray-400'
            } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <div className="font-semibold">Paddle OCR</div>
            <div className="text-xs mt-0.5">Formula & image extraction</div>
          </button>
          <button
            onClick={() => setPdfParser('pymupdf')}
            disabled={disabled}
            className={`py-2 px-6 rounded-lg border-2 transition-all ${
              pdfParser === 'pymupdf'
                ? 'border-blue-500 bg-blue-50 text-blue-700'
                : 'border-gray-300 hover:border-gray-400'
            } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <div className="font-semibold">PyMuPDF</div>
            <div className="text-xs mt-0.5">Fast text extraction</div>
          </button>
        </div>
      </div>

      {/* Start Button */}
      <div className="text-center">
        <button
          onClick={handleStart}
          disabled={!canStart}
          className={`inline-flex items-center gap-2 px-8 py-4 rounded-xl text-lg font-semibold transition-all ${
            canStart
              ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:from-blue-700 hover:to-indigo-700 shadow-lg hover:shadow-xl'
              : 'bg-gray-200 text-gray-400 cursor-not-allowed'
          }`}
        >
          <Sparkles className="w-5 h-5" />
          Start Analysis
          {totalFiles > 0 && (
            <span className="ml-1 px-2 py-0.5 bg-white/20 rounded-full text-sm">
              {totalFiles} file{totalFiles !== 1 ? 's' : ''}
            </span>
          )}
        </button>
      </div>

      {/* Hints */}
      <div className="mt-8 text-center text-sm text-gray-500">
        <p>All categories are optional · PDF files only · Analysis takes 1-3 minutes</p>
      </div>
    </div>
  );
}
