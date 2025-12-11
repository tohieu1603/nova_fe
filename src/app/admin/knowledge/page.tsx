'use client';

import React, { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  BookOpen,
  Upload,
  Trash2,
  RefreshCw,
  Search,
  Eye,
  ChevronLeft,
  ChevronRight,
  X,
  CheckCircle,
  Clock,
  AlertCircle,
  Loader2,
  Globe,
  Plus,
  ChevronDown,
  ChevronUp,
  Bot,
  FileText,
  Settings,
  Database,
  Copy,
  Key,
  MessageSquare,
  Zap,
  ExternalLink,
  MoreHorizontal,
} from 'lucide-react';
import toast from 'react-hot-toast';
import AdminLayout from '@/components/admin/AdminLayout';

const API_URL = `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api`;

interface KnowledgeDocument {
  id: string;
  title: string;
  filename: string;
  originalName: string;
  mimetype: string;
  fileSize: number;
  category: string | null;
  tags: string[];
  description: string | null;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  processingError: string | null;
  pageCount: number | null;
  wordCount: number | null;
  chunkCount: number;
  isActive: boolean;
  createdAt: string;
  assistantId?: number | null;
  assistantName?: string | null;
}

interface AIAssistant {
  id: number;
  name: string;
  slug: string;
  status: string;
  avatar_url?: string;
  api_key?: string;
  documents_count?: number;
  total_tokens?: number;
  total_messages?: number;
  total_conversations?: number;
  description?: string;
}

interface KnowledgeStats {
  totalDocuments: number;
  completedDocuments: number;
  processingDocuments: number;
  failedDocuments: number;
  pendingDocuments: number;
  totalChunks: number;
  totalSize: number;
}

const STATUS_LABELS: Record<string, string> = {
  active: 'Hoạt động',
  draft: 'Nháp',
  paused: 'Tạm dừng',
  archived: 'Lưu trữ',
};

export default function KnowledgePage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const assistantIdParam = searchParams.get('assistant');

  const [documents, setDocuments] = useState<KnowledgeDocument[]>([]);
  const [stats, setStats] = useState<KnowledgeStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedDoc, setSelectedDoc] = useState<KnowledgeDocument | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // AI Assistants state
  const [assistants, setAssistants] = useState<AIAssistant[]>([]);
  const [selectedAssistantId, setSelectedAssistantId] = useState<string | null>(assistantIdParam);
  const [loadingAssistants, setLoadingAssistants] = useState(true);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadTargetAssistant, setUploadTargetAssistant] = useState<string>('');
  const [uploadCustomPrompt, setUploadCustomPrompt] = useState<string>('');

  // Create AI Modal
  const [showCreateAIModal, setShowCreateAIModal] = useState(false);
  const [newAIName, setNewAIName] = useState('');
  const [newAISlug, setNewAISlug] = useState('');
  const [newAIDescription, setNewAIDescription] = useState('');
  const [creatingAI, setCreatingAI] = useState(false);

  // API Key
  const [regeneratingKey, setRegeneratingKey] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);

  // URL Analysis states
  const [showUrlSection, setShowUrlSection] = useState(false);
  const [urls, setUrls] = useState<string[]>(['']);
  const [analyzingUrl, setAnalyzingUrl] = useState(false);

  // Load assistants on mount
  useEffect(() => {
    loadAssistants();
  }, []);

  useEffect(() => {
    setSelectedAssistantId(assistantIdParam);
  }, [assistantIdParam]);

  useEffect(() => {
    loadData();
  }, [page, statusFilter, searchQuery, selectedAssistantId, assistants]);

  const loadAssistants = async () => {
    try {
      setLoadingAssistants(true);
      const res = await fetch(`${API_URL}/ai/assistants`);
      if (res.ok) {
        const data = await res.json();
        setAssistants(data);
      }
    } catch (error) {
      console.error('Failed to load assistants:', error);
    } finally {
      setLoadingAssistants(false);
    }
  };

  const loadAssistantDetail = async (id: string) => {
    try {
      const res = await fetch(`${API_URL}/ai/assistants/${id}`);
      if (res.ok) {
        const data = await res.json();
        // Update the assistant in the list with full details including api_key
        setAssistants(prev => prev.map(a => a.id.toString() === id ? { ...a, ...data } : a));
      }
    } catch (error) {
      console.error('Failed to load assistant detail:', error);
    }
  };

  useEffect(() => {
    if (selectedAssistantId) {
      loadAssistantDetail(selectedAssistantId);
    }
  }, [selectedAssistantId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        offset: ((page - 1) * 20).toString(),
        limit: '20',
        ...(statusFilter && { status: statusFilter }),
        ...(selectedAssistantId && { assistant_id: selectedAssistantId }),
      });

      const docsRes = await fetch(`${API_URL}/knowledge/documents?${params}`).then((r) => r.json());

      if (docsRes.documents) {
        const mappedDocs = docsRes.documents.map((doc: any) => {
          const assistant = assistants.find(a => a.id === doc.assistant_id);
          return {
            id: doc.id,
            title: doc.title,
            filename: doc.id,
            originalName: doc.title,
            mimetype: 'application/pdf',
            fileSize: doc.file_size,
            category: doc.category,
            tags: [],
            description: null,
            status: doc.status,
            processingError: null,
            pageCount: null,
            wordCount: doc.word_count,
            chunkCount: 0,
            isActive: true,
            createdAt: doc.created_at,
            assistantId: doc.assistant_id,
            assistantName: assistant?.name || null,
          };
        });
        setDocuments(mappedDocs);
        setTotalPages(Math.ceil(docsRes.total / 20));

        const completed = mappedDocs.filter((d: any) => d.status === 'completed').length;
        const processing = mappedDocs.filter((d: any) => d.status === 'processing').length;
        const failed = mappedDocs.filter((d: any) => d.status === 'failed').length;
        const pending = mappedDocs.filter((d: any) => d.status === 'pending').length;
        const totalSize = mappedDocs.reduce((sum: number, d: any) => sum + (d.fileSize || 0), 0);

        setStats({
          totalDocuments: docsRes.total,
          completedDocuments: completed,
          processingDocuments: processing,
          failedDocuments: failed,
          pendingDocuments: pending,
          totalChunks: 0,
          totalSize: totalSize,
        });
      }
    } catch (error) {
      console.error('Failed to load knowledge data:', error);
      toast.error('Không thể tải dữ liệu');
    } finally {
      setLoading(false);
    }
  };

  const handleAssistantFilter = (assistantId: string | null) => {
    setSelectedAssistantId(assistantId);
    setShowApiKey(false);
    setPage(1);
    if (assistantId) {
      router.push(`/admin/knowledge?assistant=${assistantId}`);
    } else {
      router.push('/admin/knowledge');
    }
  };

  const handleCreateAI = async () => {
    if (!newAIName.trim()) {
      toast.error('Vui lòng nhập tên AI');
      return;
    }

    const slug = newAISlug || newAIName.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');

    setCreatingAI(true);
    try {
      const res = await fetch(`${API_URL}/ai/assistants`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newAIName,
          slug: slug,
          description: newAIDescription || null,
          status: 'draft',
        }),
      });

      if (res.ok) {
        const data = await res.json();
        toast.success(`Đã tạo AI "${newAIName}"`);
        setShowCreateAIModal(false);
        setNewAIName('');
        setNewAISlug('');
        setNewAIDescription('');
        loadAssistants();
        handleAssistantFilter(data.id.toString());
      } else {
        const err = await res.json();
        toast.error(err.error || 'Không thể tạo AI');
      }
    } catch (error) {
      toast.error('Lỗi khi tạo AI');
    } finally {
      setCreatingAI(false);
    }
  };

  const handleRegenerateApiKey = async () => {
    if (!selectedAssistantId) return;
    if (!confirm('Bạn có chắc muốn tạo API key mới? Key cũ sẽ không còn hoạt động.')) return;

    setRegeneratingKey(true);
    try {
      const res = await fetch(`${API_URL}/ai/assistants/${selectedAssistantId}/regenerate-key`, {
        method: 'POST',
      });

      if (res.ok) {
        const data = await res.json();
        // Update assistant with new key
        setAssistants(prev => prev.map(a =>
          a.id.toString() === selectedAssistantId
            ? { ...a, api_key: data.api_key }
            : a
        ));
        toast.success('Đã tạo API key mới');
        setShowApiKey(true);
      } else {
        toast.error('Không thể tạo API key');
      }
    } catch (error) {
      toast.error('Lỗi khi tạo API key');
    } finally {
      setRegeneratingKey(false);
    }
  };

  const copyApiKey = (key: string) => {
    navigator.clipboard.writeText(key);
    toast.success('Đã copy API key');
  };

  const handleUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const targetId = uploadTargetAssistant || selectedAssistantId;

    setUploading(true);
    setShowUploadModal(false);

    try {
      let successCount = 0;
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const formData = new FormData();
        formData.append('file', file);
        formData.append('title', file.name);
        if (targetId) {
          formData.append('assistant_id', targetId);
        }
        if (uploadCustomPrompt.trim()) {
          formData.append('custom_prompt', uploadCustomPrompt.trim());
        }

        const response = await fetch(`${API_URL}/knowledge/upload`, {
          method: 'POST',
          body: formData,
        });

        const result = await response.json();

        if (result.success) {
          successCount++;
          await fetch(`${API_URL}/knowledge/process/${result.document_id}`, {
            method: 'POST',
          });
        }
      }

      if (successCount > 0) {
        const assistantName = assistants.find(a => a.id.toString() === targetId)?.name;
        toast.success(
          `Đã upload ${successCount} tài liệu${assistantName ? ` cho ${assistantName}` : ''}. Đang xử lý...`
        );
        loadData();
        loadAssistants();
        // Reload assistant detail to preserve api_key
        if (selectedAssistantId) {
          loadAssistantDetail(selectedAssistantId);
        }
      } else {
        toast.error('Upload thất bại');
      }
    } catch (error) {
      toast.error('Không thể upload file');
    } finally {
      setUploading(false);
      setUploadTargetAssistant('');
      setUploadCustomPrompt('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const openUploadModal = () => {
    setUploadTargetAssistant(selectedAssistantId || '');
    setShowUploadModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Bạn có chắc muốn xóa tài liệu này?')) return;

    try {
      const response = await fetch(`${API_URL}/knowledge/documents/${id}`, { method: 'DELETE' });
      const result = await response.json();

      if (result.success) {
        toast.success('Đã xóa tài liệu');
        loadData();
        loadAssistants();
        // Reload assistant detail to preserve api_key
        if (selectedAssistantId) {
          loadAssistantDetail(selectedAssistantId);
        }
      } else {
        toast.error(result.message || 'Xóa thất bại');
      }
    } catch (error) {
      toast.error('Không thể xóa tài liệu');
    }
  };

  const handleReprocess = async (id: string) => {
    try {
      const response = await fetch(`${API_URL}/knowledge/process/${id}`, { method: 'POST' });
      const result = await response.json();

      if (result.success) {
        toast.success('Đang xử lý lại...');
        loadData();
      } else {
        toast.error(result.message || 'Xử lý lại thất bại');
      }
    } catch (error) {
      toast.error('Không thể xử lý lại');
    }
  };

  const handleAnalyzeUrl = async () => {
    const validUrls = urls.filter(url => url.trim());
    if (validUrls.length === 0) {
      toast.error('Vui lòng nhập URL');
      return;
    }

    setAnalyzingUrl(true);
    try {
      const response = await fetch(`${API_URL}/knowledge/upload-url`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: validUrls[0],
          title: null,
          category: 'product',
          tags: [],
        }),
      });

      const result = await response.json();
      if (result.success) {
        toast.success(`Đã lưu URL! (${result.chunks_created} chunks)`);
        setUrls(['']);
        loadData();
      } else {
        toast.error(result.error || 'Không thể phân tích URL');
      }
    } catch (error) {
      toast.error('Lỗi khi phân tích URL');
    } finally {
      setAnalyzingUrl(false);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (!bytes) return '0 B';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const getStatusBadge = (status: string) => {
    const config: Record<string, { bg: string; text: string; icon: any }> = {
      pending: { bg: 'bg-yellow-50 border-yellow-200', text: 'text-yellow-700', icon: Clock },
      processing: { bg: 'bg-blue-50 border-blue-200', text: 'text-blue-700', icon: Loader2 },
      completed: { bg: 'bg-green-50 border-green-200', text: 'text-green-700', icon: CheckCircle },
      failed: { bg: 'bg-red-50 border-red-200', text: 'text-red-700', icon: AlertCircle },
    };
    const style = config[status] || config.pending;
    const Icon = style.icon;

    return (
      <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded border text-xs font-medium ${style.bg} ${style.text}`}>
        <Icon className={`w-3 h-3 ${status === 'processing' ? 'animate-spin' : ''}`} />
        {status}
      </span>
    );
  };

  const getAIStatusBadge = (status: string) => {
    const config: Record<string, { bg: string; text: string }> = {
      active: { bg: 'bg-green-50 border-green-200', text: 'text-green-700' },
      draft: { bg: 'bg-gray-50 border-gray-200', text: 'text-gray-600' },
      paused: { bg: 'bg-yellow-50 border-yellow-200', text: 'text-yellow-700' },
      archived: { bg: 'bg-red-50 border-red-200', text: 'text-red-600' },
    };
    const style = config[status] || config.draft;

    return (
      <span className={`inline-flex items-center px-2 py-0.5 rounded border text-xs font-medium ${style.bg} ${style.text}`}>
        {STATUS_LABELS[status] || status}
      </span>
    );
  };

  const getMimeIcon = (mimetype: string, filename?: string): string => {
    const ext = filename?.split('.').pop()?.toLowerCase() || '';
    if (mimetype.includes('pdf')) return '📄';
    if (mimetype.includes('word')) return '📝';
    if (mimetype.includes('excel') || mimetype.includes('spreadsheet')) return '📊';
    if (mimetype.includes('json') || ext === 'json') return '🔧';
    if (mimetype.includes('text')) return '📃';
    return '📁';
  };

  const selectedAssistant = assistants.find(a => a.id.toString() === selectedAssistantId);

  return (
    <AdminLayout
      title="Knowledge Base"
      subtitle="Quản lý AI và tài liệu"
      actions={
        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pdf,.doc,.docx,.xls,.xlsx,.txt,.csv,.json,.xml,.md"
            onChange={(e) => handleUpload(e.target.files)}
            className="hidden"
          />
          <button
            onClick={openUploadModal}
            disabled={uploading}
            className="flex items-center gap-2 px-4 py-2 bg-gray-900 text-white rounded-lg text-sm font-medium hover:bg-gray-800 disabled:opacity-50 transition-colors"
          >
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            {uploading ? 'Đang upload...' : 'Upload'}
          </button>
        </div>
      }
    >
      <div className="flex gap-6 min-h-[calc(100vh-180px)]">
        {/* Left Sidebar - AI List */}
        <div className="w-72 flex-shrink-0">
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden sticky top-6">
            {/* Header */}
            <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-gray-900 text-sm">AI Chatbots</h3>
                <span className="text-xs text-gray-500">{assistants.length}</span>
              </div>
            </div>

            {/* Create AI Button */}
            <div className="p-3 border-b border-gray-100">
              <button
                onClick={() => setShowCreateAIModal(true)}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 border border-dashed border-gray-300 text-gray-600 rounded-lg text-sm font-medium hover:border-gray-400 hover:text-gray-700 hover:bg-gray-50 transition-colors"
              >
                <Plus className="w-4 h-4" />
                Tạo AI mới
              </button>
            </div>

            <div className="max-h-[calc(100vh-400px)] overflow-y-auto">
              {/* All Documents Option */}
              <button
                onClick={() => handleAssistantFilter(null)}
                className={`w-full px-4 py-3 flex items-center gap-3 hover:bg-gray-50 transition-colors border-l-2 ${
                  !selectedAssistantId ? 'border-l-gray-900 bg-gray-50' : 'border-l-transparent'
                }`}
              >
                <div className="w-9 h-9 rounded-lg bg-gray-100 flex items-center justify-center">
                  <Database className="w-4 h-4 text-gray-600" />
                </div>
                <div className="flex-1 text-left">
                  <p className="font-medium text-gray-900 text-sm">Tất cả tài liệu</p>
                  <p className="text-xs text-gray-500">{stats?.totalDocuments || 0} tài liệu</p>
                </div>
              </button>

              {/* AI Assistants List */}
              {loadingAssistants ? (
                <div className="p-6 text-center">
                  <Loader2 className="w-5 h-5 animate-spin mx-auto text-gray-400" />
                </div>
              ) : assistants.length === 0 ? (
                <div className="p-6 text-center">
                  <Bot className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                  <p className="text-sm text-gray-500">Chưa có AI nào</p>
                </div>
              ) : (
                assistants.map((assistant) => {
                  const isSelected = selectedAssistantId === assistant.id.toString();

                  return (
                    <button
                      key={assistant.id}
                      onClick={() => handleAssistantFilter(assistant.id.toString())}
                      className={`w-full px-4 py-3 flex items-center gap-3 hover:bg-gray-50 transition-colors border-l-2 ${
                        isSelected ? 'border-l-gray-900 bg-gray-50' : 'border-l-transparent'
                      }`}
                    >
                      <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                        isSelected ? 'bg-gray-900' : 'bg-gray-100'
                      }`}>
                        {assistant.avatar_url ? (
                          <img src={assistant.avatar_url} alt={assistant.name} className="w-9 h-9 rounded-lg object-cover" />
                        ) : (
                          <Bot className={`w-4 h-4 ${isSelected ? 'text-white' : 'text-gray-600'}`} />
                        )}
                      </div>
                      <div className="flex-1 text-left min-w-0">
                        <p className="font-medium text-gray-900 text-sm truncate">{assistant.name}</p>
                        <p className="text-xs text-gray-500">
                          {assistant.documents_count || 0} tài liệu
                        </p>
                      </div>
                      <div className={`w-2 h-2 rounded-full ${
                        assistant.status === 'active' ? 'bg-green-500' :
                        assistant.status === 'paused' ? 'bg-yellow-500' : 'bg-gray-300'
                      }`} />
                    </button>
                  );
                })
              )}
            </div>

            {/* Footer */}
            <div className="p-3 border-t border-gray-100">
              <Link
                href="/admin/assistants"
                className="flex items-center justify-center gap-2 px-3 py-2 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-50 rounded-lg transition-colors"
              >
                <Settings className="w-4 h-4" />
                Quản lý AI
              </Link>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 space-y-4">
          {/* Selected AI Info Card */}
          {selectedAssistant && (
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <div className="p-5">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-xl bg-gray-100 flex items-center justify-center">
                      {selectedAssistant.avatar_url ? (
                        <img src={selectedAssistant.avatar_url} alt={selectedAssistant.name} className="w-14 h-14 rounded-xl object-cover" />
                      ) : (
                        <Bot className="w-7 h-7 text-gray-500" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-lg font-semibold text-gray-900">{selectedAssistant.name}</h2>
                        {getAIStatusBadge(selectedAssistant.status)}
                      </div>
                      {selectedAssistant.description && (
                        <p className="text-sm text-gray-500 mt-0.5">{selectedAssistant.description}</p>
                      )}
                      <p className="text-xs text-gray-400 mt-1">/{selectedAssistant.slug}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/admin/assistants?edit=${selectedAssistant.id}`}
                      className="px-3 py-1.5 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
                    >
                      Chỉnh sửa
                    </Link>
                    <button
                      onClick={() => handleAssistantFilter(null)}
                      className="px-3 py-1.5 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
                    >
                      Xem tất cả
                    </button>
                  </div>
                </div>

                {/* Stats Row */}
                <div className="flex items-center gap-6 mt-4 pt-4 border-t border-gray-100">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-gray-400" />
                    <span className="text-sm text-gray-600">{stats?.totalDocuments || 0} tài liệu</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-gray-400" />
                    <span className="text-sm text-gray-600">{selectedAssistant.total_messages || 0} tin nhắn</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Zap className="w-4 h-4 text-gray-400" />
                    <span className="text-sm text-gray-600">{(selectedAssistant.total_tokens || 0).toLocaleString()} tokens</span>
                  </div>
                </div>

                {/* API Key Section */}
                <div className="mt-4 pt-4 border-t border-gray-100">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Key className="w-4 h-4 text-gray-400" />
                      <span className="text-sm font-medium text-gray-700">API Key</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setShowApiKey(!showApiKey)}
                        className="text-xs text-gray-500 hover:text-gray-700"
                      >
                        {showApiKey ? 'Ẩn' : 'Hiện'}
                      </button>
                      <button
                        onClick={handleRegenerateApiKey}
                        disabled={regeneratingKey}
                        className="text-xs text-blue-600 hover:text-blue-700 disabled:opacity-50"
                      >
                        {regeneratingKey ? 'Đang tạo...' : 'Tạo mới'}
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm font-mono text-gray-700 truncate">
                      {selectedAssistant.api_key
                        ? showApiKey
                          ? selectedAssistant.api_key
                          : selectedAssistant.api_key.substring(0, 8) + '••••••••' + selectedAssistant.api_key.substring(selectedAssistant.api_key.length - 4)
                        : 'Chưa có API key'
                      }
                    </code>
                    {selectedAssistant.api_key && (
                      <button
                        onClick={() => copyApiKey(selectedAssistant.api_key!)}
                        className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                        title="Copy API key"
                      >
                        <Copy className="w-4 h-4 text-gray-500" />
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-gray-400 mt-2">
                    Sử dụng API key này trong header <code className="bg-gray-100 px-1 rounded">X-API-Key</code> khi gọi API chat
                  </p>
                </div>

                {/* Upload Style Document Section */}
                <div className="mt-4 pt-4 border-t border-gray-100">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Settings className="w-4 h-4 text-gray-400" />
                      <span className="text-sm font-medium text-gray-700">Upload tài liệu huấn luyện</span>
                    </div>
                  </div>
                  <p className="text-xs text-gray-500 mb-3">
                    Upload file Sales Script, bảng hướng dẫn tư vấn để AI tự động học cách trả lời
                  </p>
                  <div className="flex items-center gap-2">
                    <input
                      type="file"
                      id="style-upload"
                      accept=".pdf,.docx,.doc,.txt,.png,.jpg,.jpeg"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;

                        const formData = new FormData();
                        formData.append('file', file);

                        toast.loading('Đang phân tích tài liệu...', { id: 'style-upload' });

                        try {
                          const res = await fetch(`${API_URL}/ai/assistants/${selectedAssistant.id}/upload-style`, {
                            method: 'POST',
                            body: formData,
                          });
                          const result = await res.json();

                          if (result.success) {
                            toast.success('Đã cập nhật style cho AI', { id: 'style-upload' });
                            loadAssistantDetail(selectedAssistant.id.toString());
                          } else {
                            toast.error(result.error || 'Không thể phân tích tài liệu', { id: 'style-upload' });
                          }
                        } catch (error) {
                          toast.error('Lỗi khi upload tài liệu', { id: 'style-upload' });
                        }
                        e.target.value = '';
                      }}
                    />
                    <label
                      htmlFor="style-upload"
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 border-2 border-dashed border-gray-200 rounded-lg hover:border-gray-400 hover:bg-gray-50 transition-colors cursor-pointer"
                    >
                      <Upload className="w-4 h-4 text-gray-400" />
                      <span className="text-sm text-gray-600">Chọn file PDF, ảnh, DOCX...</span>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Stats Cards - Only show when no AI selected */}
          {!selectedAssistant && stats && (
            <div className="grid grid-cols-4 gap-4">
              <div className="bg-white rounded-lg border border-gray-200 p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                    <FileText className="w-5 h-5 text-gray-600" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Tài liệu</p>
                    <p className="text-xl font-semibold text-gray-900">{stats.totalDocuments}</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-lg border border-gray-200 p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-green-50 rounded-lg flex items-center justify-center">
                    <CheckCircle className="w-5 h-5 text-green-600" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Hoàn thành</p>
                    <p className="text-xl font-semibold text-green-600">{stats.completedDocuments}</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-lg border border-gray-200 p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-yellow-50 rounded-lg flex items-center justify-center">
                    <Loader2 className="w-5 h-5 text-yellow-600" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Đang xử lý</p>
                    <p className="text-xl font-semibold text-yellow-600">{stats.processingDocuments + stats.pendingDocuments}</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-lg border border-gray-200 p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                    <Database className="w-5 h-5 text-gray-600" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Dung lượng</p>
                    <p className="text-xl font-semibold text-gray-900">{formatFileSize(stats.totalSize)}</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* URL Import Section - Collapsible */}
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <button
              onClick={() => setShowUrlSection(!showUrlSection)}
              className="w-full px-4 py-3 flex items-center justify-between hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <Globe className="w-5 h-5 text-gray-400" />
                <span className="font-medium text-gray-700 text-sm">Import từ URL</span>
              </div>
              {showUrlSection ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
            </button>

            {showUrlSection && (
              <div className="px-4 pb-4 border-t border-gray-100 pt-3">
                <div className="flex gap-2">
                  <div className="flex-1 relative">
                    <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="url"
                      placeholder="https://example.com/product"
                      value={urls[0]}
                      onChange={(e) => setUrls([e.target.value])}
                      onKeyDown={(e) => e.key === 'Enter' && handleAnalyzeUrl()}
                      className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent"
                    />
                  </div>
                  <button
                    onClick={handleAnalyzeUrl}
                    disabled={analyzingUrl || !urls[0].trim()}
                    className="px-4 py-2 bg-gray-900 text-white rounded-lg text-sm font-medium hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                  >
                    {analyzingUrl ? <Loader2 className="w-4 h-4 animate-spin" /> : <ExternalLink className="w-4 h-4" />}
                    {analyzingUrl ? 'Đang xử lý...' : 'Phân tích'}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Search & Filters */}
          <div className="bg-white rounded-lg border border-gray-200 p-3">
            <div className="flex items-center gap-3">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Tìm kiếm tài liệu..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 cursor-pointer"
              >
                <option value="">Tất cả trạng thái</option>
                <option value="pending">Pending</option>
                <option value="processing">Processing</option>
                <option value="completed">Completed</option>
                <option value="failed">Failed</option>
              </select>
              <button onClick={loadData} className="p-2 hover:bg-gray-100 rounded-lg transition-colors" title="Refresh">
                <RefreshCw className="w-4 h-4 text-gray-600" />
              </button>
            </div>
          </div>

          {/* Documents Table */}
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            {loading ? (
              <div className="p-12 text-center">
                <Loader2 className="w-8 h-8 animate-spin mx-auto text-gray-400" />
                <p className="mt-3 text-sm text-gray-500">Đang tải...</p>
              </div>
            ) : documents.length === 0 ? (
              <div className="p-12 text-center">
                <BookOpen className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                <p className="font-medium text-gray-900 mb-1">
                  {selectedAssistant ? `Chưa có tài liệu cho ${selectedAssistant.name}` : 'Chưa có tài liệu'}
                </p>
                <p className="text-sm text-gray-500 mb-4">Upload tài liệu để bắt đầu</p>
                <button
                  onClick={openUploadModal}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-gray-900 text-white rounded-lg text-sm font-medium hover:bg-gray-800 transition-colors"
                >
                  <Upload className="w-4 h-4" />
                  Upload tài liệu
                </button>
              </div>
            ) : (
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tài liệu</th>
                    {!selectedAssistantId && (
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">AI</th>
                    )}
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Trạng thái</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Kích thước</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {documents.map((doc) => (
                    <tr key={doc.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <span className="text-xl">{getMimeIcon(doc.mimetype, doc.originalName)}</span>
                          <div>
                            <p className="font-medium text-gray-900 text-sm line-clamp-1">{doc.title}</p>
                            <p className="text-xs text-gray-500">{new Date(doc.createdAt).toLocaleDateString('vi-VN')}</p>
                          </div>
                        </div>
                      </td>
                      {!selectedAssistantId && (
                        <td className="px-4 py-3">
                          {doc.assistantId ? (
                            <button
                              onClick={() => handleAssistantFilter(doc.assistantId!.toString())}
                              className="inline-flex items-center gap-1 px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs hover:bg-gray-200 transition-colors"
                            >
                              <Bot className="w-3 h-3" />
                              {doc.assistantName || `AI #${doc.assistantId}`}
                            </button>
                          ) : (
                            <span className="text-xs text-gray-400">—</span>
                          )}
                        </td>
                      )}
                      <td className="px-4 py-3">{getStatusBadge(doc.status)}</td>
                      <td className="px-4 py-3 text-sm text-gray-600">{formatFileSize(doc.fileSize)}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button onClick={() => setSelectedDoc(doc)} className="p-1.5 hover:bg-gray-100 rounded transition-colors" title="Chi tiết">
                            <Eye className="w-4 h-4 text-gray-500" />
                          </button>
                          {doc.status === 'failed' && (
                            <button onClick={() => handleReprocess(doc.id)} className="p-1.5 hover:bg-blue-50 rounded transition-colors" title="Xử lý lại">
                              <RefreshCw className="w-4 h-4 text-blue-600" />
                            </button>
                          )}
                          <button onClick={() => handleDelete(doc.id)} className="p-1.5 hover:bg-red-50 rounded transition-colors" title="Xóa">
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {totalPages > 1 && (
              <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-between bg-gray-50">
                <p className="text-sm text-gray-500">Trang {page} / {totalPages}</p>
                <div className="flex items-center gap-1">
                  <button onClick={() => setPage(page - 1)} disabled={page === 1} className="p-1.5 hover:bg-white rounded disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button onClick={() => setPage(page + 1)} disabled={page === totalPages} className="p-1.5 hover:bg-white rounded disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Create AI Modal */}
      {showCreateAIModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg w-full max-w-md overflow-hidden shadow-xl">
            <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">Tạo AI Chatbot mới</h2>
              <button onClick={() => setShowCreateAIModal(false)} className="p-1 hover:bg-gray-100 rounded transition-colors">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Tên AI *</label>
                <input
                  type="text"
                  value={newAIName}
                  onChange={(e) => {
                    setNewAIName(e.target.value);
                    setNewAISlug(e.target.value.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, ''));
                  }}
                  placeholder="VD: AI Tư Vấn Bất Động Sản"
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent"
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Slug (URL)</label>
                <input
                  type="text"
                  value={newAISlug}
                  onChange={(e) => setNewAISlug(e.target.value)}
                  placeholder="ai-tu-van-bds"
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent"
                />
                <p className="mt-1 text-xs text-gray-500">Dùng cho URL và API endpoint</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Mô tả</label>
                <textarea
                  value={newAIDescription}
                  onChange={(e) => setNewAIDescription(e.target.value)}
                  placeholder="Mô tả ngắn về AI này..."
                  rows={2}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent resize-none"
                />
              </div>
            </div>
            <div className="px-5 py-4 bg-gray-50 flex justify-end gap-2 border-t border-gray-200">
              <button
                onClick={() => setShowCreateAIModal(false)}
                className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
              >
                Hủy
              </button>
              <button
                onClick={handleCreateAI}
                disabled={creatingAI || !newAIName.trim()}
                className="px-4 py-2 bg-gray-900 text-white rounded-lg text-sm font-medium hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
              >
                {creatingAI && <Loader2 className="w-4 h-4 animate-spin" />}
                {creatingAI ? 'Đang tạo...' : 'Tạo AI'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Upload Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg w-full max-w-md overflow-hidden shadow-xl">
            <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">Upload tài liệu</h2>
              <button onClick={() => setShowUploadModal(false)} className="p-1 hover:bg-gray-100 rounded transition-colors">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Chọn AI Chatbot</label>
                <select
                  value={uploadTargetAssistant}
                  onChange={(e) => setUploadTargetAssistant(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 cursor-pointer"
                >
                  <option value="">— Không gán AI (chung) —</option>
                  {assistants.map((assistant) => (
                    <option key={assistant.id} value={assistant.id.toString()}>
                      {assistant.name} ({assistant.documents_count || 0} tài liệu)
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-gray-500">Tài liệu sẽ chỉ được AI này sử dụng</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Custom Prompt (tùy chọn)
                </label>
                <textarea
                  value={uploadCustomPrompt}
                  onChange={(e) => setUploadCustomPrompt(e.target.value)}
                  placeholder="VD: Phân tích tài liệu này và tạo bảng Sales Script với các cột: Sản phẩm, Giới thiệu ngắn gọn, Khai thác thông tin, Khơi gợi nhu cầu, TV màu sắc..."
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 resize-none"
                  rows={4}
                />
                <p className="mt-1 text-xs text-gray-500">
                  Hướng dẫn AI cách phân tích và trích xuất thông tin từ tài liệu
                </p>
              </div>

              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-gray-200 rounded-lg p-8 text-center hover:border-gray-400 hover:bg-gray-50 transition-colors cursor-pointer"
              >
                <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                <p className="text-sm text-gray-600 mb-1">Kéo thả file vào đây</p>
                <p className="text-xs text-gray-500">hoặc click để chọn</p>
                <p className="mt-2 text-xs text-gray-400">PDF, DOCX, TXT, JSON, MD (tối đa 50MB)</p>
              </div>
            </div>
            <div className="px-5 py-4 bg-gray-50 flex justify-end border-t border-gray-200">
              <button
                onClick={() => setShowUploadModal(false)}
                className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Document Detail Modal */}
      {selectedDoc && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg w-full max-w-lg max-h-[80vh] overflow-hidden shadow-xl">
            <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">Chi tiết tài liệu</h2>
              <button onClick={() => setSelectedDoc(null)} className="p-1 hover:bg-gray-100 rounded transition-colors">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto max-h-[50vh]">
              <div className="flex items-start gap-4 mb-5">
                <span className="text-4xl">{getMimeIcon(selectedDoc.mimetype, selectedDoc.originalName)}</span>
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900">{selectedDoc.title}</h3>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {getStatusBadge(selectedDoc.status)}
                    {selectedDoc.assistantId && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-gray-100 text-gray-700 rounded text-xs">
                        <Bot className="w-3 h-3" />
                        {selectedDoc.assistantName || `AI #${selectedDoc.assistantId}`}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 p-4 bg-gray-50 rounded-lg">
                <div>
                  <p className="text-xs text-gray-500">Kích thước</p>
                  <p className="font-medium text-gray-900 text-sm">{formatFileSize(selectedDoc.fileSize)}</p>
                </div>
                {selectedDoc.wordCount && (
                  <div>
                    <p className="text-xs text-gray-500">Số từ</p>
                    <p className="font-medium text-gray-900 text-sm">{selectedDoc.wordCount.toLocaleString()}</p>
                  </div>
                )}
                <div>
                  <p className="text-xs text-gray-500">Ngày tạo</p>
                  <p className="font-medium text-gray-900 text-sm">{new Date(selectedDoc.createdAt).toLocaleDateString('vi-VN')}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">ID</p>
                  <p className="font-mono text-xs text-gray-600 truncate">{selectedDoc.id}</p>
                </div>
              </div>
            </div>
            <div className="px-5 py-4 border-t border-gray-200 flex justify-end gap-2 bg-gray-50">
              {selectedDoc.status === 'failed' && (
                <button
                  onClick={() => { handleReprocess(selectedDoc.id); setSelectedDoc(null); }}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors flex items-center gap-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  Xử lý lại
                </button>
              )}
              <button
                onClick={() => { handleDelete(selectedDoc.id); setSelectedDoc(null); }}
                className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 transition-colors flex items-center gap-2"
              >
                <Trash2 className="w-4 h-4" />
                Xóa
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
