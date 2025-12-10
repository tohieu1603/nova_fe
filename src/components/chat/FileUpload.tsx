'use client';

import React, { useRef, useState, useCallback } from 'react';
import { Paperclip, Image, X, Loader2, FileText, File } from 'lucide-react';
import { uploadApi, FileAttachment } from '@/lib/api';

interface FileUploadProps {
  onFilesUploaded: (files: FileAttachment[]) => void;
  onUploadStart?: () => void;
  disabled?: boolean;
  maxFiles?: number;
  accept?: string;
}

export default function FileUpload({
  onFilesUploaded,
  onUploadStart,
  disabled = false,
  maxFiles = 5,
  accept = 'image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.csv',
}: FileUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const selectedFiles = Array.from(e.target.files || []);
      if (selectedFiles.length === 0) return;

      // Limit number of files
      const filesToUpload = selectedFiles.slice(0, maxFiles);

      setIsUploading(true);
      onUploadStart?.();

      try {
        const result = await uploadApi.uploadFiles(filesToUpload);

        if (result.success && result.data.files) {
          onFilesUploaded(result.data.files);
        }
      } catch (error) {
        console.error('Upload error:', error);
        alert('Upload failed. Please try again.');
      } finally {
        setIsUploading(false);
        // Reset input
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      }
    },
    [maxFiles, onFilesUploaded, onUploadStart]
  );

  const handleClick = () => {
    if (!disabled && !isUploading) {
      fileInputRef.current?.click();
    }
  };

  return (
    <div className="relative">
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept={accept}
        onChange={handleFileChange}
        className="hidden"
        disabled={disabled || isUploading}
      />
      <button
        type="button"
        onClick={handleClick}
        disabled={disabled || isUploading}
        className="p-2.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
        title="Attach files"
      >
        {isUploading ? (
          <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
        ) : (
          <Paperclip className="w-5 h-5" />
        )}
      </button>
    </div>
  );
}

// Preview component for uploaded files
interface FilePreviewProps {
  files: FileAttachment[];
  onRemove: (fileId: string) => void;
}

export function FilePreview({ files, onRemove }: FilePreviewProps) {
  if (files.length === 0) return null;

  const getFileIcon = (mimetype: string) => {
    if (mimetype.startsWith('image/')) return Image;
    if (mimetype.includes('pdf')) return FileText;
    return File;
  };

  return (
    <div className="flex flex-wrap gap-2">
      {files.map((file) => {
        const Icon = getFileIcon(file.mimetype);
        const isImage = file.isImage;

        return (
          <div
            key={file.id}
            className="relative group rounded-xl overflow-hidden border border-gray-200 bg-white shadow-sm"
          >
            {isImage && file.thumbnail ? (
              <div className="w-16 h-16 relative">
                <img
                  src={`${process.env.NEXT_PUBLIC_API_URL?.replace('/api', '')}${file.thumbnail}`}
                  alt={file.originalName}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
              </div>
            ) : (
              <div className="w-16 h-16 flex flex-col items-center justify-center p-2 bg-gray-50">
                <Icon className="w-6 h-6 text-gray-400" />
                <span className="text-[10px] text-gray-500 truncate max-w-full mt-1 font-medium">
                  {file.originalName.length > 10
                    ? file.originalName.slice(0, 8) + '...'
                    : file.originalName}
                </span>
              </div>
            )}

            {/* Remove button */}
            <button
              onClick={() => onRemove(file.id)}
              className="absolute -top-1 -right-1 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-all duration-200 shadow-md hover:bg-red-600"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
