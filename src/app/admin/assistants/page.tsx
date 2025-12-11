'use client';

import React, { useEffect, useState } from 'react';
import {
  Bot,
  Plus,
  Search,
  Settings,
  Trash2,
  Copy,
  Eye,
  EyeOff,
  CheckCircle,
  Clock,
  XCircle,
  RefreshCw,
  BookOpen,
  MessageSquare,
  Coins,
  X,
  ChevronLeft,
  ChevronRight,
  Key,
  Globe,
  Loader2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import AdminLayout from '@/components/admin/AdminLayout';

const API_URL = `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api`;

interface AIAssistant {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  avatar_url: string | null;
  system_prompt: string;
  welcome_message: string;
  model_name: string;
  temperature: number;
  max_tokens: number;
  api_key: string;
  rate_limit_per_minute: number;
  rate_limit_per_day: number;
  status: 'active' | 'inactive' | 'draft';
  is_public: boolean;
  industry: string | null;
  language: string;
  total_conversations: number;
  total_messages: number;
  total_tokens: number;
  total_cost: number;
  documents_count: number;
  created_at: string;
  updated_at?: string;
}

interface AIAssistantStats {
  total_assistants: number;
  active_assistants: number;
  total_conversations: number;
  total_messages: number;
  total_tokens: number;
  total_cost: number;
}

export default function AssistantsPage() {
  const [assistants, setAssistants] = useState<AIAssistant[]>([]);
  const [stats, setStats] = useState<AIAssistantStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedAssistant, setSelectedAssistant] = useState<AIAssistant | null>(null);
  const [showApiKey, setShowApiKey] = useState<number | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);

  useEffect(() => {
    loadData();
  }, [statusFilter]);

  const loadData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (statusFilter) params.append('status', statusFilter);

      const [assistantsRes, statsRes] = await Promise.all([
        fetch(`${API_URL}/ai/assistants?${params}`).then(r => r.json()),
        fetch(`${API_URL}/ai/assistants/stats`).then(r => r.json())
      ]);

      setAssistants(assistantsRes || []);
      setStats(statsRes);
    } catch (error) {
      console.error('Failed to load assistants:', error);
      toast.error('Khong the tai du lieu');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Ban co chac muon xoa AI Assistant nay? Tat ca documents va usage se bi xoa.')) return;

    try {
      const res = await fetch(`${API_URL}/ai/assistants/${id}`, { method: 'DELETE' });
      const result = await res.json();

      if (result.success) {
        toast.success('Da xoa AI Assistant');
        loadData();
      } else {
        toast.error(result.error || 'Xoa that bai');
      }
    } catch (error) {
      toast.error('Khong the xoa');
    }
  };

  const handleRegenerateKey = async (id: number) => {
    if (!confirm('Tao lai API key? Key cu se khong con hoat dong.')) return;

    try {
      const res = await fetch(`${API_URL}/ai/assistants/${id}/regenerate-key`, { method: 'POST' });
      const result = await res.json();

      if (result.success) {
        toast.success('Da tao lai API key');
        loadData();
      } else {
        toast.error(result.error || 'That bai');
      }
    } catch (error) {
      toast.error('Khong the tao lai key');
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('Da copy!');
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, { bg: string; text: string; icon: any }> = {
      active: { bg: 'bg-green-100', text: 'text-green-700', icon: CheckCircle },
      inactive: { bg: 'bg-gray-100', text: 'text-gray-700', icon: XCircle },
      draft: { bg: 'bg-yellow-100', text: 'text-yellow-700', icon: Clock },
    };
    const style = styles[status] || styles.draft;
    const Icon = style.icon;

    return (
      <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs ${style.bg} ${style.text}`}>
        <Icon className="w-3 h-3" />
        {status}
      </span>
    );
  };

  const filteredAssistants = assistants.filter(a =>
    !searchQuery ||
    a.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    a.slug.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <AdminLayout
      title="AI Assistants"
      subtitle="Quan ly cac AI Assistant va knowledge base cua chung"
      actions={
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-medium hover:bg-indigo-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Tao AI moi
        </button>
      }
    >
      <div className="space-y-6">
        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
            <div className="bg-white rounded-xl p-4 shadow-sm">
              <p className="text-sm text-gray-500">Tong AI</p>
              <p className="text-2xl font-bold text-gray-900">{stats.total_assistants}</p>
            </div>
            <div className="bg-white rounded-xl p-4 shadow-sm">
              <p className="text-sm text-gray-500">Dang hoat dong</p>
              <p className="text-2xl font-bold text-green-600">{stats.active_assistants}</p>
            </div>
            <div className="bg-white rounded-xl p-4 shadow-sm">
              <p className="text-sm text-gray-500">Conversations</p>
              <p className="text-2xl font-bold text-blue-600">{(stats.total_conversations ?? 0).toLocaleString()}</p>
            </div>
            <div className="bg-white rounded-xl p-4 shadow-sm">
              <p className="text-sm text-gray-500">Messages</p>
              <p className="text-2xl font-bold text-purple-600">{(stats.total_messages ?? 0).toLocaleString()}</p>
            </div>
            <div className="bg-white rounded-xl p-4 shadow-sm">
              <p className="text-sm text-gray-500">Tokens</p>
              <p className="text-2xl font-bold text-orange-600">{((stats.total_tokens ?? 0) / 1000).toFixed(1)}K</p>
            </div>
            <div className="bg-white rounded-xl p-4 shadow-sm">
              <p className="text-sm text-gray-500">Chi phi</p>
              <p className="text-2xl font-bold text-red-600">${(stats.total_cost ?? 0).toFixed(4)}</p>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="bg-white rounded-xl p-4 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Tim kiem AI..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">Tat ca trang thai</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="draft">Draft</option>
            </select>
            <button
              onClick={loadData}
              className="p-2 hover:bg-gray-100 rounded-lg"
              title="Refresh"
            >
              <RefreshCw className="w-5 h-5 text-gray-600" />
            </button>
          </div>
        </div>

        {/* Assistants Grid */}
        {loading ? (
          <div className="bg-white rounded-xl p-12 shadow-sm text-center">
            <Loader2 className="w-8 h-8 animate-spin mx-auto text-indigo-600" />
            <p className="mt-4 text-gray-500">Dang tai...</p>
          </div>
        ) : filteredAssistants.length === 0 ? (
          <div className="bg-white rounded-xl p-12 shadow-sm text-center">
            <Bot className="w-12 h-12 mx-auto text-gray-300" />
            <p className="mt-4 text-gray-500">Chua co AI Assistant nao</p>
            <button
              onClick={() => setShowCreateModal(true)}
              className="mt-4 text-indigo-600 hover:text-indigo-700"
            >
              Tao AI dau tien
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredAssistants.map((assistant) => (
              <div
                key={assistant.id}
                className="bg-white rounded-xl shadow-sm overflow-hidden hover:shadow-md transition-shadow"
              >
                {/* Header */}
                <div className="p-4 border-b border-gray-100">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-indigo-100 rounded-xl flex items-center justify-center">
                        {assistant.avatar_url ? (
                          <img src={assistant.avatar_url} alt={assistant.name} className="w-full h-full rounded-xl object-cover" />
                        ) : (
                          <Bot className="w-6 h-6 text-indigo-600" />
                        )}
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900">{assistant.name}</h3>
                        <p className="text-sm text-gray-500">{assistant.slug}</p>
                      </div>
                    </div>
                    {getStatusBadge(assistant.status)}
                  </div>
                  {assistant.description && (
                    <p className="mt-3 text-sm text-gray-600 line-clamp-2">{assistant.description}</p>
                  )}
                </div>

                {/* Stats */}
                <div className="p-4 grid grid-cols-3 gap-2 bg-gray-50">
                  <div className="text-center">
                    <p className="text-lg font-semibold text-gray-900">{assistant.documents_count}</p>
                    <p className="text-xs text-gray-500">Documents</p>
                  </div>
                  <div className="text-center">
                    <p className="text-lg font-semibold text-gray-900">{assistant.total_messages}</p>
                    <p className="text-xs text-gray-500">Messages</p>
                  </div>
                  <div className="text-center">
                    <p className="text-lg font-semibold text-gray-900">${assistant.total_cost.toFixed(3)}</p>
                    <p className="text-xs text-gray-500">Cost</p>
                  </div>
                </div>

                {/* API Key */}
                <div className="p-4 border-t border-gray-100">
                  <div className="flex items-center gap-2">
                    <Key className="w-4 h-4 text-gray-400" />
                    <code className="flex-1 text-xs bg-gray-100 px-2 py-1 rounded font-mono truncate">
                      {showApiKey === assistant.id ? assistant.api_key : '••••••••••••••••'}
                    </code>
                    <button
                      onClick={() => setShowApiKey(showApiKey === assistant.id ? null : assistant.id)}
                      className="p-1.5 hover:bg-gray-100 rounded"
                      title={showApiKey === assistant.id ? 'An' : 'Hien thi'}
                    >
                      {showApiKey === assistant.id ? (
                        <EyeOff className="w-4 h-4 text-gray-500" />
                      ) : (
                        <Eye className="w-4 h-4 text-gray-500" />
                      )}
                    </button>
                    <button
                      onClick={() => copyToClipboard(assistant.api_key)}
                      className="p-1.5 hover:bg-gray-100 rounded"
                      title="Copy API Key"
                    >
                      <Copy className="w-4 h-4 text-gray-500" />
                    </button>
                  </div>
                </div>

                {/* Actions */}
                <div className="p-4 border-t border-gray-100 flex items-center gap-2">
                  <button
                    onClick={() => {
                      setSelectedAssistant(assistant);
                      setShowEditModal(true);
                    }}
                    className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-indigo-50 text-indigo-600 rounded-lg hover:bg-indigo-100 transition-colors text-sm"
                  >
                    <Settings className="w-4 h-4" />
                    Cau hinh
                  </button>
                  <button
                    onClick={() => window.location.href = `/admin/knowledge?assistant=${assistant.id}`}
                    className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-purple-50 text-purple-600 rounded-lg hover:bg-purple-100 transition-colors text-sm"
                  >
                    <BookOpen className="w-4 h-4" />
                    Documents
                  </button>
                  <button
                    onClick={() => handleDelete(assistant.id)}
                    className="p-2 hover:bg-red-50 rounded-lg"
                    title="Xoa"
                  >
                    <Trash2 className="w-4 h-4 text-red-500" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Create Modal */}
        {showCreateModal && (
          <CreateAssistantModal
            onClose={() => setShowCreateModal(false)}
            onCreated={() => {
              setShowCreateModal(false);
              loadData();
            }}
          />
        )}

        {/* Edit Modal */}
        {showEditModal && selectedAssistant && (
          <EditAssistantModal
            assistant={selectedAssistant}
            onClose={() => {
              setShowEditModal(false);
              setSelectedAssistant(null);
            }}
            onSaved={() => {
              setShowEditModal(false);
              setSelectedAssistant(null);
              loadData();
            }}
            onRegenerateKey={() => handleRegenerateKey(selectedAssistant.id)}
          />
        )}
      </div>
    </AdminLayout>
  );
}

// Create Assistant Modal
function CreateAssistantModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    description: '',
    system_prompt: 'Ban la tro ly AI than thien, ho tro khach hang tu van san pham va dich vu.',
    welcome_message: 'Xin chao! Toi co the giup gi cho ban?',
    model_name: 'deepseek-chat',
    temperature: 0.7,
    max_tokens: 1000,
    status: 'draft',
    is_public: false,
    industry: '',
    language: 'vi',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.slug) {
      toast.error('Vui long nhap ten va slug');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/ai/assistants`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const result = await res.json();

      if (result.id) {
        toast.success('Da tao AI Assistant!');
        onCreated();
      } else {
        toast.error(result.error || 'Tao that bai');
      }
    } catch (error) {
      toast.error('Khong the tao AI');
    } finally {
      setLoading(false);
    }
  };

  const generateSlug = (name: string) => {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden">
        <div className="p-6 border-b border-gray-100 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900">Tao AI Assistant moi</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto max-h-[calc(90vh-140px)] space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Ten AI *</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => {
                  setFormData({
                    ...formData,
                    name: e.target.value,
                    slug: formData.slug || generateSlug(e.target.value)
                  });
                }}
                className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="AI Ban Hang"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Slug *</label>
              <input
                type="text"
                value={formData.slug}
                onChange={(e) => setFormData({ ...formData, slug: generateSlug(e.target.value) })}
                className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="ai-ban-hang"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Mo ta</label>
            <input
              type="text"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="AI tu van san pham cho shop X"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">System Prompt</label>
            <textarea
              value={formData.system_prompt}
              onChange={(e) => setFormData({ ...formData, system_prompt: e.target.value })}
              rows={4}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
              placeholder="Huong dan cach AI tra loi..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Welcome Message</label>
            <input
              type="text"
              value={formData.welcome_message}
              onChange={(e) => setFormData({ ...formData, welcome_message: e.target.value })}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="Xin chao! Toi co the giup gi cho ban?"
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Temperature</label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="2"
                value={formData.temperature}
                onChange={(e) => setFormData({ ...formData, temperature: parseFloat(e.target.value) })}
                className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Max Tokens</label>
              <input
                type="number"
                value={formData.max_tokens}
                onChange={(e) => setFormData({ ...formData, max_tokens: parseInt(e.target.value) })}
                className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Trang thai</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="draft">Draft</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nganh</label>
              <input
                type="text"
                value={formData.industry}
                onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
                className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="e-commerce, healthcare, ..."
              />
            </div>
            <div className="flex items-center pt-6">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.is_public}
                  onChange={(e) => setFormData({ ...formData, is_public: e.target.checked })}
                  className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500"
                />
                <span className="text-sm text-gray-700">Public (cho phep embed khong can auth)</span>
              </label>
            </div>
          </div>
        </form>

        <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
          >
            Huy
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition-colors flex items-center gap-2"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            Tao AI
          </button>
        </div>
      </div>
    </div>
  );
}

// Edit Assistant Modal
function EditAssistantModal({
  assistant,
  onClose,
  onSaved,
  onRegenerateKey,
}: {
  assistant: AIAssistant;
  onClose: () => void;
  onSaved: () => void;
  onRegenerateKey: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: assistant.name,
    description: assistant.description || '',
    system_prompt: assistant.system_prompt,
    welcome_message: assistant.welcome_message,
    model_name: assistant.model_name,
    temperature: assistant.temperature,
    max_tokens: assistant.max_tokens,
    status: assistant.status,
    is_public: assistant.is_public,
    industry: assistant.industry || '',
    rate_limit_per_minute: assistant.rate_limit_per_minute,
    rate_limit_per_day: assistant.rate_limit_per_day,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/ai/assistants/${assistant.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const result = await res.json();

      if (result.id) {
        toast.success('Da cap nhat AI Assistant!');
        onSaved();
      } else {
        toast.error(result.error || 'Cap nhat that bai');
      }
    } catch (error) {
      toast.error('Khong the cap nhat');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden">
        <div className="p-6 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Cau hinh AI Assistant</h2>
            <p className="text-sm text-gray-500">{assistant.slug}</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto max-h-[calc(90vh-140px)] space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Ten AI</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Mo ta</label>
            <input
              type="text"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">System Prompt</label>
            <textarea
              value={formData.system_prompt}
              onChange={(e) => setFormData({ ...formData, system_prompt: e.target.value })}
              rows={5}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Welcome Message</label>
            <input
              type="text"
              value={formData.welcome_message}
              onChange={(e) => setFormData({ ...formData, welcome_message: e.target.value })}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Temperature</label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="2"
                value={formData.temperature}
                onChange={(e) => setFormData({ ...formData, temperature: parseFloat(e.target.value) })}
                className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Max Tokens</label>
              <input
                type="number"
                value={formData.max_tokens}
                onChange={(e) => setFormData({ ...formData, max_tokens: parseInt(e.target.value) })}
                className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Trang thai</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="draft">Draft</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Rate Limit/Phut</label>
              <input
                type="number"
                value={formData.rate_limit_per_minute}
                onChange={(e) => setFormData({ ...formData, rate_limit_per_minute: parseInt(e.target.value) })}
                className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Rate Limit/Ngay</label>
              <input
                type="number"
                value={formData.rate_limit_per_day}
                onChange={(e) => setFormData({ ...formData, rate_limit_per_day: parseInt(e.target.value) })}
                className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.is_public}
                onChange={(e) => setFormData({ ...formData, is_public: e.target.checked })}
                className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500"
              />
              <span className="text-sm text-gray-700">Public</span>
            </label>
          </div>

          {/* API Key Section */}
          <div className="pt-4 border-t border-gray-200">
            <label className="block text-sm font-medium text-gray-700 mb-2">API Key</label>
            <div className="flex items-center gap-2">
              <code className="flex-1 text-sm bg-gray-100 px-3 py-2 rounded-lg font-mono">
                {assistant.api_key}
              </code>
              <button
                type="button"
                onClick={onRegenerateKey}
                className="px-3 py-2 text-orange-600 hover:bg-orange-50 rounded-lg text-sm flex items-center gap-1"
              >
                <RefreshCw className="w-4 h-4" />
                Tao lai
              </button>
            </div>
          </div>
        </form>

        <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
          >
            Huy
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition-colors flex items-center gap-2"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            Luu thay doi
          </button>
        </div>
      </div>
    </div>
  );
}
