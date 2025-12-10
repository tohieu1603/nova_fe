'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import {
  takeoverApi,
  TakeoverRequest,
  TakeoverMessage,
  TakeoverConversation,
  TakeoverStats,
} from '@/lib/api';
import toast from 'react-hot-toast';
import {
  MessageCircle,
  AlertTriangle,
  Clock,
  User,
  Bot,
  Send,
  Play,
  X,
  RefreshCw,
  Phone,
  Smartphone,
  Globe,
  CheckCircle2,
  XCircle,
  AlertCircle,
} from 'lucide-react';

export default function LiveChatPage() {
  // State
  const [requests, setRequests] = useState<TakeoverRequest[]>([]);
  const [stats, setStats] = useState<TakeoverStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState<TakeoverRequest | null>(null);
  const [conversation, setConversation] = useState<TakeoverConversation | null>(null);
  const [messages, setMessages] = useState<TakeoverMessage[]>([]);
  const [messageInput, setMessageInput] = useState('');
  const [sending, setSending] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Load takeover requests
  const loadRequests = useCallback(async () => {
    try {
      const data = await takeoverApi.listRequests();
      setRequests(data.requests || []);
    } catch (error) {
      console.error('Failed to load requests:', error);
    }
  }, []);

  // Load stats
  const loadStats = async () => {
    try {
      const data = await takeoverApi.getStats();
      setStats(data.stats);
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  };

  // Load messages for selected conversation
  const loadMessages = useCallback(async (conversationId: string) => {
    setLoadingMessages(true);
    try {
      const data = await takeoverApi.getMessages(conversationId);
      if (data.success) {
        setMessages(data.messages || []);
        setConversation(data.conversation);
      }
    } catch (error) {
      console.error('Failed to load messages:', error);
    } finally {
      setLoadingMessages(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await Promise.all([loadRequests(), loadStats()]);
      setLoading(false);
    };
    init();
  }, [loadRequests]);

  // Poll for new requests every 10 seconds
  useEffect(() => {
    pollIntervalRef.current = setInterval(() => {
      loadRequests();
      if (selectedRequest) {
        loadMessages(selectedRequest.conversation_id);
      }
    }, 10000);

    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
    };
  }, [loadRequests, selectedRequest, loadMessages]);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Select a request and load its messages
  const handleSelectRequest = async (request: TakeoverRequest) => {
    setSelectedRequest(request);
    await loadMessages(request.conversation_id);
  };

  // Acknowledge request
  const handleAcknowledge = async (requestId: number) => {
    try {
      await takeoverApi.acknowledge(requestId);
      toast.success('Đã xác nhận');
      loadRequests();
    } catch {
      toast.error('Thao tác thất bại');
    }
  };

  // Dismiss request
  const handleDismiss = async (requestId: number) => {
    const reason = prompt('Lý do bỏ qua (nếu có):');
    if (reason === null) return;

    try {
      await takeoverApi.dismiss(requestId, reason || undefined);
      toast.success('Đã bỏ qua');
      if (selectedRequest?.id === requestId) {
        setSelectedRequest(null);
        setMessages([]);
        setConversation(null);
      }
      loadRequests();
    } catch {
      toast.error('Thao tác thất bại');
    }
  };

  // Take over conversation
  const handleTakeover = async () => {
    if (!selectedRequest) return;

    try {
      await takeoverApi.takeover(selectedRequest.conversation_id);
      toast.success('Đã tiếp nhận hội thoại - AI sẽ tạm dừng');
      loadRequests();
      loadMessages(selectedRequest.conversation_id);
    } catch {
      toast.error('Tiếp nhận thất bại');
    }
  };

  // Send message
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageInput.trim() || !selectedRequest) return;

    setSending(true);
    try {
      await takeoverApi.sendMessage(selectedRequest.conversation_id, messageInput.trim());
      setMessageInput('');
      await loadMessages(selectedRequest.conversation_id);
    } catch {
      toast.error('Gửi tin nhắn thất bại');
    } finally {
      setSending(false);
    }
  };

  // Resume AI
  const handleResumeAI = async () => {
    if (!selectedRequest) return;

    const notes = prompt('Ghi chú khi trả lại cho AI (nếu có):');
    if (notes === null) return;

    try {
      await takeoverApi.resumeAI(selectedRequest.conversation_id, notes || undefined);
      toast.success('Đã trả lại cho AI');
      setSelectedRequest(null);
      setMessages([]);
      setConversation(null);
      loadRequests();
    } catch {
      toast.error('Thao tác thất bại');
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

  // Get status badge
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-700">
            <Clock className="w-3 h-3" /> Chờ xử lý
          </span>
        );
      case 'acknowledged':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
            <AlertCircle className="w-3 h-3" /> Đã xác nhận
          </span>
        );
      case 'taken_over':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700">
            <CheckCircle2 className="w-3 h-3" /> Đang xử lý
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
            {status}
          </span>
        );
    }
  };

  // Get frustration color
  const getFrustrationColor = (score: number) => {
    if (score >= 0.85) return 'text-red-600 bg-red-50';
    if (score >= 0.7) return 'text-orange-600 bg-orange-50';
    if (score >= 0.5) return 'text-yellow-600 bg-yellow-50';
    return 'text-gray-600 bg-gray-50';
  };

  return (
    <AdminLayout
      title="Live Chat"
      subtitle="Quản lý hội thoại cần hỗ trợ từ nhân viên"
      actions={
        <button
          onClick={() => {
            loadRequests();
            loadStats();
          }}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
        >
          <RefreshCw className="w-4 h-4" />
          Làm mới
        </button>
      }
    >
      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-xl p-4 border border-gray-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-yellow-100 flex items-center justify-center">
                <Clock className="w-5 h-5 text-yellow-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats.pending}</p>
                <p className="text-sm text-gray-500">Chờ xử lý</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-4 border border-gray-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                <MessageCircle className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats.active_takeovers}</p>
                <p className="text-sm text-gray-500">Đang xử lý</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-4 border border-gray-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats.today_requests}</p>
                <p className="text-sm text-gray-500">Hôm nay</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-4 border border-gray-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center">
                <AlertCircle className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">
                  {(stats.avg_frustration_score * 100).toFixed(0)}%
                </p>
                <p className="text-sm text-gray-500">Độ khó chịu TB</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Request List */}
        <div className="lg:col-span-1 bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="p-4 border-b border-gray-200">
            <h2 className="font-semibold text-gray-900">Danh sách yêu cầu</h2>
            <p className="text-sm text-gray-500 mt-1">
              {requests.length} hội thoại cần hỗ trợ
            </p>
          </div>

          <div className="divide-y divide-gray-100 max-h-[calc(100vh-400px)] overflow-y-auto">
            {loading ? (
              <div className="p-8 text-center">
                <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="mt-2 text-sm text-gray-500">Đang tải...</p>
              </div>
            ) : requests.length === 0 ? (
              <div className="p-8 text-center">
                <CheckCircle2 className="w-12 h-12 text-green-400 mx-auto" />
                <p className="mt-2 text-gray-500">Không có yêu cầu nào</p>
                <p className="text-sm text-gray-400">Hệ thống đang hoạt động tốt</p>
              </div>
            ) : (
              requests.map((request) => (
                <div
                  key={request.id}
                  onClick={() => handleSelectRequest(request)}
                  className={`p-4 cursor-pointer transition-colors ${
                    selectedRequest?.id === request.id
                      ? 'bg-indigo-50 border-l-4 border-indigo-500'
                      : 'hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      {getChannelIcon(request.channel_type)}
                      <span className="font-medium text-gray-900">
                        {request.customer_name || request.channel_user_id || 'Ẩn danh'}
                      </span>
                    </div>
                    {getStatusBadge(request.status)}
                  </div>

                  <p className="text-sm text-gray-600 line-clamp-2 mb-2">
                    {request.last_customer_message}
                  </p>

                  <div className="flex items-center justify-between">
                    <span className={`text-xs px-2 py-1 rounded-full ${getFrustrationColor(request.frustration_score)}`}>
                      Khó chịu: {(request.frustration_score * 100).toFixed(0)}%
                    </span>
                    <span className="text-xs text-gray-400">
                      {new Date(request.created_at).toLocaleTimeString('vi-VN')}
                    </span>
                  </div>

                  {request.frustration_signals?.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {request.frustration_signals.slice(0, 3).map((signal, i) => (
                        <span key={i} className="text-xs bg-red-50 text-red-600 px-2 py-0.5 rounded">
                          {signal}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Chat Panel */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 flex flex-col overflow-hidden">
          {selectedRequest ? (
            <>
              {/* Chat Header */}
              <div className="p-4 border-b border-gray-200 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center">
                    {getChannelIcon(selectedRequest.channel_type)}
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">
                      {selectedRequest.customer_name || selectedRequest.channel_user_id || 'Ẩn danh'}
                    </h3>
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                      <span className="capitalize">{selectedRequest.channel_type}</span>
                      {conversation?.handled_by === 'human' && (
                        <span className="text-green-600">• Đang chat trực tiếp</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {conversation?.handled_by !== 'human' && (
                    <button
                      onClick={handleTakeover}
                      className="flex items-center gap-2 px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm font-medium"
                    >
                      <MessageCircle className="w-4 h-4" />
                      Tiếp nhận
                    </button>
                  )}

                  {conversation?.handled_by === 'human' && (
                    <button
                      onClick={handleResumeAI}
                      className="flex items-center gap-2 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium"
                    >
                      <Bot className="w-4 h-4" />
                      Trả lại AI
                    </button>
                  )}

                  {selectedRequest.status === 'pending' && (
                    <>
                      <button
                        onClick={() => handleAcknowledge(selectedRequest.id)}
                        className="flex items-center gap-2 px-3 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm font-medium"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Xác nhận
                      </button>
                      <button
                        onClick={() => handleDismiss(selectedRequest.id)}
                        className="flex items-center gap-2 px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-sm font-medium"
                      >
                        <XCircle className="w-4 h-4" />
                        Bỏ qua
                      </button>
                    </>
                  )}

                  <button
                    onClick={() => {
                      setSelectedRequest(null);
                      setMessages([]);
                      setConversation(null);
                    }}
                    className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 max-h-[calc(100vh-500px)] min-h-[300px]">
                {loadingMessages ? (
                  <div className="flex items-center justify-center h-full">
                    <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
                  </div>
                ) : messages.length === 0 ? (
                  <div className="text-center text-gray-500 py-8">
                    Chưa có tin nhắn nào
                  </div>
                ) : (
                  messages.map((msg, index) => (
                    <div
                      key={msg.id || index}
                      className={`flex ${
                        msg.role === 'customer' ? 'justify-start' : 'justify-end'
                      }`}
                    >
                      <div
                        className={`max-w-[70%] rounded-2xl px-4 py-2 ${
                          msg.role === 'customer'
                            ? 'bg-gray-100 text-gray-900'
                            : msg.role === 'staff'
                            ? 'bg-green-600 text-white'
                            : msg.role === 'assistant'
                            ? 'bg-indigo-600 text-white'
                            : 'bg-yellow-100 text-yellow-900'
                        }`}
                      >
                        {msg.role !== 'customer' && (
                          <div className="flex items-center gap-1 mb-1 text-xs opacity-75">
                            {msg.role === 'staff' ? (
                              <>
                                <User className="w-3 h-3" /> Nhân viên
                              </>
                            ) : msg.role === 'assistant' ? (
                              <>
                                <Bot className="w-3 h-3" /> AI
                              </>
                            ) : (
                              'Hệ thống'
                            )}
                          </div>
                        )}
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                        <p className={`text-xs mt-1 ${
                          msg.role === 'customer' ? 'text-gray-400' : 'opacity-75'
                        }`}>
                          {new Date(msg.created_at).toLocaleTimeString('vi-VN')}
                        </p>
                      </div>
                    </div>
                  ))
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Message Input */}
              {conversation?.handled_by === 'human' && (
                <form onSubmit={handleSendMessage} className="p-4 border-t border-gray-200">
                  <div className="flex items-center gap-3">
                    <input
                      type="text"
                      value={messageInput}
                      onChange={(e) => setMessageInput(e.target.value)}
                      placeholder="Nhập tin nhắn..."
                      className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      disabled={sending}
                    />
                    <button
                      type="submit"
                      disabled={sending || !messageInput.trim()}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                      {sending ? (
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                      Gửi
                    </button>
                  </div>
                </form>
              )}

              {/* Show message if not taken over */}
              {conversation?.handled_by !== 'human' && (
                <div className="p-4 border-t border-gray-200 bg-yellow-50">
                  <p className="text-sm text-yellow-700 text-center">
                    <AlertTriangle className="w-4 h-4 inline mr-1" />
                    Bấm &quot;Tiếp nhận&quot; để chat trực tiếp với khách hàng. AI sẽ tạm dừng trả lời.
                  </p>
                </div>
              )}
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-gray-500">
              <div className="text-center">
                <MessageCircle className="w-16 h-16 mx-auto text-gray-300 mb-4" />
                <h3 className="font-medium text-gray-900 mb-1">Chọn một hội thoại</h3>
                <p className="text-sm">Chọn từ danh sách bên trái để xem chi tiết và hỗ trợ khách hàng</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
