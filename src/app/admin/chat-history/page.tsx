'use client';

import { useState, useEffect, useCallback } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { adminApi, chatApi } from '@/lib/api';
import toast from 'react-hot-toast';
import {
  MessageCircle,
  Search,
  Filter,
  Smartphone,
  Globe,
  Phone,
  User,
  Bot,
  Clock,
  X,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Eye,
  Edit3,
  Save,
  Send,
  Power,
  PowerOff,
  MessageSquare,
} from 'lucide-react';

interface ConversationItem {
  id: string;
  customer_name: string;
  customer_phone: string | null;
  channel_type: string;
  status: string;
  handled_by: string;
  primary_intent: string | null;
  sentiment: string | null;
  funnel_stage: string;
  message_count: number;
  frustration_score: number;
  last_message: string | null;
  last_messages_preview: Array<{
    role: string;
    content: string;
    created_at: string | null;
  }>;
  created_at: string | null;
  updated_at: string | null;
}

interface ChatMessage {
  id: string;
  role: string;
  content: string;
  intent: string | null;
  sentiment: string | null;
  metadata: Record<string, unknown>;
  created_at: string | null;
}

interface ConversationDetail {
  id: string;
  customer: {
    id: string | null;
    name: string;
    phone: string | null;
    email: string | null;
    tier: string | null;
  };
  channel_type: string;
  status: string;
  handled_by: string;
  takeover_admin: string | null;
  primary_intent: string | null;
  sentiment: string | null;
  funnel_stage: string;
  conversion_probability: number;
  frustration_score: number;
  frustration_signals: string[];
  buying_signals: string[];
  objections: string[];
  products_interested: string[];
  ai_disabled?: boolean;
  created_at: string | null;
  updated_at: string | null;
}

export default function ChatHistoryPage() {
  // State
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const limit = 30;

  // Filters
  const [search, setSearch] = useState('');
  const [channelFilter, setChannelFilter] = useState<string>('');
  const [hasPhoneFilter, setHasPhoneFilter] = useState<boolean | undefined>();
  const [statusFilter, setStatusFilter] = useState<string>('');

  // Detail panel
  const [selectedConversation, setSelectedConversation] = useState<ConversationDetail | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Edit phone modal
  const [showPhoneModal, setShowPhoneModal] = useState(false);
  const [phoneInput, setPhoneInput] = useState('');
  const [savingPhone, setSavingPhone] = useState(false);

  // AI toggle and admin reply
  const [aiDisabled, setAiDisabled] = useState(false);
  const [togglingAI, setTogglingAI] = useState(false);
  const [adminReply, setAdminReply] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  // Load conversations
  const loadConversations = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminApi.getChatHistory({
        limit,
        offset: page * limit,
        channel: channelFilter || undefined,
        search: search || undefined,
        has_phone: hasPhoneFilter,
        status: statusFilter || undefined,
        days: 30,
      });
      setConversations(data.conversations || []);
      setTotal(data.total || 0);
    } catch (error) {
      console.error('Failed to load chat history:', error);
      toast.error('Không thể tải lịch sử chat');
    } finally {
      setLoading(false);
    }
  }, [page, channelFilter, search, hasPhoneFilter, statusFilter]);

  // Load conversation detail
  const loadDetail = async (conversationId: string) => {
    setLoadingDetail(true);
    try {
      const data = await adminApi.getChatDetail(conversationId);
      if (data.success) {
        setSelectedConversation(data.conversation);
        setMessages(data.messages || []);
        // Set AI disabled state from conversation
        setAiDisabled(data.conversation?.ai_disabled || false);
      }
    } catch (error) {
      console.error('Failed to load conversation detail:', error);
      toast.error('Không thể tải chi tiết hội thoại');
    } finally {
      setLoadingDetail(false);
    }
  };

  // Initial load
  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  // Handle search
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(0);
    loadConversations();
  };

  // Handle save phone
  const handleSavePhone = async () => {
    if (!selectedConversation || !phoneInput.trim()) return;

    setSavingPhone(true);
    try {
      const result = await adminApi.updateConversationPhone(selectedConversation.id, phoneInput.trim());
      if (result.success) {
        toast.success(result.message);
        setShowPhoneModal(false);
        setPhoneInput('');
        loadConversations();
        loadDetail(selectedConversation.id);
      } else {
        toast.error(result.error || 'Lưu thất bại');
      }
    } catch {
      toast.error('Lưu SĐT thất bại');
    } finally {
      setSavingPhone(false);
    }
  };

  // Handle toggle AI
  const handleToggleAI = async () => {
    if (!selectedConversation) return;

    setTogglingAI(true);
    try {
      const result = await chatApi.toggleAI(selectedConversation.id, !aiDisabled);
      if (result.success) {
        setAiDisabled(result.ai_disabled);
        toast.success(result.message);
      } else {
        toast.error(result.error || 'Không thể thay đổi trạng thái AI');
      }
    } catch {
      toast.error('Lỗi khi thay đổi trạng thái AI');
    } finally {
      setTogglingAI(false);
    }
  };

  // Handle admin reply
  const handleAdminReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedConversation || !adminReply.trim()) return;

    setSendingReply(true);
    try {
      const result = await chatApi.adminReply(selectedConversation.id, adminReply.trim());
      if (result.success) {
        toast.success('Đã gửi tin nhắn');
        setAdminReply('');
        // Reload messages to show new reply
        loadDetail(selectedConversation.id);
      } else {
        toast.error(result.error || 'Gửi thất bại');
      }
    } catch {
      toast.error('Lỗi khi gửi tin nhắn');
    } finally {
      setSendingReply(false);
    }
  };

  // Get channel icon
  const getChannelIcon = (channel: string) => {
    switch (channel?.toLowerCase()) {
      case 'zalo':
        return <Smartphone className="w-4 h-4 text-blue-500" />;
      case 'web':
        return <Globe className="w-4 h-4 text-green-500" />;
      default:
        return <MessageCircle className="w-4 h-4 text-gray-500" />;
    }
  };

  // Get sentiment badge
  const getSentimentBadge = (sentiment: string | null) => {
    const colors: Record<string, string> = {
      positive: 'bg-green-100 text-green-700',
      negative: 'bg-red-100 text-red-700',
      neutral: 'bg-gray-100 text-gray-700',
    };
    return colors[sentiment || 'neutral'] || colors.neutral;
  };

  // Get funnel stage badge
  const getFunnelBadge = (stage: string) => {
    const colors: Record<string, string> = {
      started: 'bg-gray-100 text-gray-700',
      engaged: 'bg-blue-100 text-blue-700',
      interested: 'bg-yellow-100 text-yellow-700',
      intent_to_buy: 'bg-orange-100 text-orange-700',
      link_sent: 'bg-purple-100 text-purple-700',
      converted: 'bg-green-100 text-green-700',
    };
    return colors[stage] || colors.started;
  };

  const totalPages = Math.ceil(total / limit);

  return (
    <AdminLayout
      title="Lịch sử Chat"
      subtitle={`${total} cuộc hội thoại`}
      actions={
        <button
          onClick={loadConversations}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
        >
          <RefreshCw className="w-4 h-4" />
          Làm mới
        </button>
      }
    >
      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 mb-6">
        <form onSubmit={handleSearch} className="flex flex-wrap gap-4 items-end">
          {/* Search */}
          <div className="flex-1 min-w-[200px]">
            <label className="block text-sm font-medium text-gray-700 mb-1">Tìm kiếm</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tên, SĐT, ID..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Channel Filter */}
          <div className="w-40">
            <label className="block text-sm font-medium text-gray-700 mb-1">Kênh</label>
            <select
              value={channelFilter}
              onChange={(e) => setChannelFilter(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">Tất cả</option>
              <option value="zalo">Zalo</option>
              <option value="web">Web</option>
              <option value="messenger">Messenger</option>
            </select>
          </div>

          {/* Has Phone Filter */}
          <div className="w-40">
            <label className="block text-sm font-medium text-gray-700 mb-1">SĐT</label>
            <select
              value={hasPhoneFilter === undefined ? '' : hasPhoneFilter ? 'yes' : 'no'}
              onChange={(e) => {
                const val = e.target.value;
                setHasPhoneFilter(val === '' ? undefined : val === 'yes');
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">Tất cả</option>
              <option value="yes">Có SĐT</option>
              <option value="no">Chưa có SĐT</option>
            </select>
          </div>

          {/* Status Filter */}
          <div className="w-40">
            <label className="block text-sm font-medium text-gray-700 mb-1">Trạng thái</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">Tất cả</option>
              <option value="active">Đang chat</option>
              <option value="closed">Đã đóng</option>
              <option value="handed_off">Human takeover</option>
            </select>
          </div>

          <button
            type="submit"
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 flex items-center gap-2"
          >
            <Filter className="w-4 h-4" />
            Lọc
          </button>
        </form>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Conversation List */}
        <div className="lg:col-span-1 bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="divide-y divide-gray-100 max-h-[calc(100vh-350px)] overflow-y-auto">
            {loading ? (
              <div className="p-8 text-center">
                <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="mt-2 text-sm text-gray-500">Đang tải...</p>
              </div>
            ) : conversations.length === 0 ? (
              <div className="p-8 text-center">
                <MessageCircle className="w-12 h-12 text-gray-300 mx-auto" />
                <p className="mt-2 text-gray-500">Không có hội thoại nào</p>
              </div>
            ) : (
              conversations.map((conv) => (
                <div
                  key={conv.id}
                  onClick={() => loadDetail(conv.id)}
                  className={`p-4 cursor-pointer transition-colors ${
                    selectedConversation?.id === conv.id
                      ? 'bg-indigo-50 border-l-4 border-indigo-500'
                      : 'hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      {getChannelIcon(conv.channel_type)}
                      <span className="font-medium text-gray-900 text-sm">
                        {conv.customer_name}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className={`text-xs px-2 py-0.5 rounded-full capitalize ${
                        conv.channel_type?.toLowerCase() === 'zalo' ? 'bg-blue-100 text-blue-700' :
                        conv.channel_type?.toLowerCase() === 'messenger' ? 'bg-purple-100 text-purple-700' :
                        'bg-green-100 text-green-700'
                      }`}>
                        {conv.channel_type || 'Web'}
                      </span>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${getFunnelBadge(conv.funnel_stage)}`}>
                        {conv.funnel_stage.replace('_', ' ')}
                      </span>
                    </div>
                  </div>

                  {conv.customer_phone ? (
                    <div className="flex items-center gap-1 text-xs text-green-600 mb-2">
                      <Phone className="w-3 h-3" />
                      {conv.customer_phone}
                    </div>
                  ) : (
                    <div className="flex items-center gap-1 text-xs text-gray-400 mb-2">
                      <Phone className="w-3 h-3" />
                      Chưa có SĐT
                    </div>
                  )}

                  <p className="text-sm text-gray-600 line-clamp-2 mb-2">
                    {conv.last_message || 'Không có tin nhắn'}
                  </p>

                  <div className="flex items-center justify-between text-xs text-gray-400">
                    <span>{conv.message_count} tin nhắn</span>
                    <span>
                      {conv.updated_at
                        ? new Date(conv.updated_at).toLocaleDateString('vi-VN', {
                            day: '2-digit',
                            month: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : ''}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="p-3 border-t border-gray-200 flex items-center justify-between">
              <span className="text-sm text-gray-500">
                Trang {page + 1} / {totalPages}
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage(Math.max(0, page - 1))}
                  disabled={page === 0}
                  className="p-1 rounded hover:bg-gray-100 disabled:opacity-50"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  onClick={() => setPage(Math.min(totalPages - 1, page + 1))}
                  disabled={page >= totalPages - 1}
                  className="p-1 rounded hover:bg-gray-100 disabled:opacity-50"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Detail Panel */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 flex flex-col overflow-hidden">
          {selectedConversation ? (
            <>
              {/* Header */}
              <div className="p-4 border-b border-gray-200">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center">
                      {getChannelIcon(selectedConversation.channel_type)}
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">
                        {selectedConversation.customer.name}
                      </h3>
                      <div className="flex items-center gap-3 text-sm text-gray-500 mt-1">
                        <span className="capitalize">{selectedConversation.channel_type}</span>
                        {selectedConversation.customer.phone ? (
                          <span className="flex items-center gap-1 text-green-600">
                            <Phone className="w-3 h-3" />
                            {selectedConversation.customer.phone}
                          </span>
                        ) : (
                          <button
                            onClick={() => setShowPhoneModal(true)}
                            className="flex items-center gap-1 text-indigo-600 hover:underline"
                          >
                            <Edit3 className="w-3 h-3" />
                            Thêm SĐT
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {/* Toggle AI Button */}
                    <button
                      onClick={handleToggleAI}
                      disabled={togglingAI}
                      className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                        aiDisabled
                          ? 'bg-red-100 text-red-700 hover:bg-red-200'
                          : 'bg-green-100 text-green-700 hover:bg-green-200'
                      }`}
                      title={aiDisabled ? 'Bật AI trả lời' : 'Tắt AI - Admin trả lời'}
                    >
                      {togglingAI ? (
                        <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                      ) : aiDisabled ? (
                        <>
                          <PowerOff className="w-4 h-4" />
                          AI tắt
                        </>
                      ) : (
                        <>
                          <Bot className="w-4 h-4" />
                          AI bật
                        </>
                      )}
                    </button>

                    <button
                      onClick={() => {
                        setSelectedConversation(null);
                        setMessages([]);
                        setAiDisabled(false);
                      }}
                      className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* Tags */}
                <div className="flex flex-wrap gap-2 mt-3">
                  <span className={`text-xs px-2 py-1 rounded-full ${getSentimentBadge(selectedConversation.sentiment)}`}>
                    {selectedConversation.sentiment || 'neutral'}
                  </span>
                  <span className={`text-xs px-2 py-1 rounded-full ${getFunnelBadge(selectedConversation.funnel_stage)}`}>
                    {selectedConversation.funnel_stage.replace('_', ' ')}
                  </span>
                  {selectedConversation.handled_by === 'human' && (
                    <span className="text-xs px-2 py-1 rounded-full bg-orange-100 text-orange-700">
                      Human takeover
                    </span>
                  )}
                  {selectedConversation.conversion_probability > 0 && (
                    <span className="text-xs px-2 py-1 rounded-full bg-indigo-100 text-indigo-700">
                      {(selectedConversation.conversion_probability * 100).toFixed(0)}% khả năng mua
                    </span>
                  )}
                </div>

                {/* Signals */}
                {selectedConversation.buying_signals.length > 0 && (
                  <div className="mt-3">
                    <span className="text-xs text-gray-500">Tín hiệu mua: </span>
                    {selectedConversation.buying_signals.slice(0, 3).map((signal, i) => (
                      <span key={i} className="text-xs bg-green-50 text-green-600 px-2 py-0.5 rounded ml-1">
                        {signal}
                      </span>
                    ))}
                  </div>
                )}

                {selectedConversation.objections.length > 0 && (
                  <div className="mt-2">
                    <span className="text-xs text-gray-500">Phản đối: </span>
                    {selectedConversation.objections.slice(0, 3).map((obj, i) => (
                      <span key={i} className="text-xs bg-red-50 text-red-600 px-2 py-0.5 rounded ml-1">
                        {obj}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 max-h-[calc(100vh-550px)] min-h-[250px] bg-gray-50">
                {loadingDetail ? (
                  <div className="flex items-center justify-center h-full">
                    <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
                  </div>
                ) : messages.length === 0 ? (
                  <div className="text-center text-gray-500 py-8">
                    Chưa có tin nhắn nào
                  </div>
                ) : (
                  messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex ${msg.role === 'customer' ? 'justify-start' : 'justify-end'}`}
                    >
                      <div
                        className={`max-w-[75%] rounded-2xl px-4 py-2 ${
                          msg.role === 'customer'
                            ? 'bg-white border border-gray-200 text-gray-900'
                            : msg.role === 'staff'
                            ? 'bg-green-600 text-white'
                            : msg.role === 'assistant'
                            ? (msg.metadata as Record<string, unknown>)?.from_admin
                              ? 'bg-orange-500 text-white'
                              : 'bg-indigo-600 text-white'
                            : 'bg-yellow-100 text-yellow-900'
                        }`}
                      >
                        {/* Role label with channel icon */}
                        <div className="flex items-center gap-1 mb-1 text-xs opacity-75">
                          {msg.role === 'customer' ? (
                            <>
                              {selectedConversation?.channel_type?.toLowerCase() === 'zalo' ? (
                                <Smartphone className="w-3 h-3 text-blue-500" />
                              ) : selectedConversation?.channel_type?.toLowerCase() === 'messenger' ? (
                                <MessageSquare className="w-3 h-3 text-blue-600" />
                              ) : (
                                <Globe className="w-3 h-3 text-green-500" />
                              )}
                              <span className="capitalize">{selectedConversation?.channel_type || 'Khách'}</span>
                            </>
                          ) : msg.role === 'staff' ? (
                            <>
                              <User className="w-3 h-3" /> Nhân viên
                            </>
                          ) : msg.role === 'assistant' ? (
                            (msg.metadata as Record<string, unknown>)?.from_admin ? (
                              <>
                                <User className="w-3 h-3" /> Admin
                              </>
                            ) : (
                              <>
                                <Bot className="w-3 h-3" /> AI
                              </>
                            )
                          ) : (
                            'Hệ thống'
                          )}
                        </div>
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                        <div className={`flex items-center gap-2 mt-1 text-xs ${
                          msg.role === 'customer' ? 'text-gray-400' : 'opacity-75'
                        }`}>
                          {msg.created_at && (
                            <span>{new Date(msg.created_at).toLocaleTimeString('vi-VN')}</span>
                          )}
                          {msg.intent && (
                            <span className="px-1.5 py-0.5 bg-black/10 rounded">
                              {msg.intent}
                            </span>
                          )}
                          {(msg.metadata as Record<string, unknown>)?.detected_phone && (
                            <span className="px-1.5 py-0.5 bg-green-500/20 rounded text-green-100">
                              📞 {String((msg.metadata as Record<string, unknown>).detected_phone)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Admin Reply Form */}
              <div className="p-4 border-t border-gray-200 bg-white">
                <form onSubmit={handleAdminReply} className="flex items-center gap-3">
                  <input
                    type="text"
                    value={adminReply}
                    onChange={(e) => setAdminReply(e.target.value)}
                    placeholder={aiDisabled ? "Nhập tin nhắn (AI đang tắt)..." : "Nhập tin nhắn để gửi trực tiếp..."}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    disabled={sendingReply}
                  />
                  <button
                    type="submit"
                    disabled={sendingReply || !adminReply.trim()}
                    className="p-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed"
                    title="Gửi tin nhắn (Admin)"
                  >
                    {sendingReply ? (
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <Send className="w-5 h-5" />
                    )}
                  </button>
                </form>
                {aiDisabled && (
                  <p className="text-xs text-red-600 mt-2">
                    ⚠️ AI đang tắt cho cuộc hội thoại này. Bạn cần trả lời thủ công.
                  </p>
                )}
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-gray-500">
              <div className="text-center">
                <Eye className="w-16 h-16 mx-auto text-gray-300 mb-4" />
                <h3 className="font-medium text-gray-900 mb-1">Chọn một hội thoại</h3>
                <p className="text-sm">Chọn từ danh sách bên trái để xem chi tiết</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Phone Modal */}
      {showPhoneModal && selectedConversation && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Thêm số điện thoại</h3>
            <p className="text-sm text-gray-500 mb-4">
              Nhập SĐT để liên kết với khách hàng này. Nếu SĐT đã tồn tại, hội thoại sẽ được gắn với khách hàng có sẵn.
            </p>
            <input
              type="tel"
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
              placeholder="0901234567"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 mb-4"
              autoFocus
            />
            <div className="flex items-center justify-end gap-3">
              <button
                onClick={() => {
                  setShowPhoneModal(false);
                  setPhoneInput('');
                }}
                className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg"
              >
                Hủy
              </button>
              <button
                onClick={handleSavePhone}
                disabled={!phoneInput.trim() || savingPhone}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 flex items-center gap-2"
              >
                {savingPhone ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Lưu
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
