'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Send,
  Phone,
  Lock,
  ArrowRight,
  Eye,
  EyeOff,
  AlertCircle,
  LogOut,
  MessageSquare,
  Bot,
  ChevronLeft,
  Save,
} from 'lucide-react';
import { useChat } from '@/hooks/useChat';
import { FileAttachment, authApi, chatApi } from '@/lib/api';
import { AxiosError } from 'axios';
import ChatMessage from './ChatMessage';
import ProductCard from './ProductCard';
import QuickReplies from './QuickReplies';
import FileUpload, { FilePreview } from './FileUpload';

interface ChatWidgetProps {
  onClose: () => void;
  customerId?: string;
  phone?: string;
  embedded?: boolean;
  shopId?: string;
}

type AuthStep = 'guest' | 'phone' | 'create_pin' | 'verify_pin' | 'done';

export default function ChatWidget({ onClose, customerId: initialCustomerId, phone: initialPhone, embedded = false, shopId }: ChatWidgetProps) {
  // Auth state - start with guest mode
  const [authStep, setAuthStep] = useState<AuthStep>('guest');
  const [phoneInput, setPhoneInput] = useState('');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [customerId, setCustomerId] = useState(initialCustomerId || '');
  const [phone, setPhone] = useState(initialPhone || '');
  const [customerName, setCustomerName] = useState<string | null>(null);

  // Chat state
  const [input, setInput] = useState('');
  const [pendingFiles, setPendingFiles] = useState<FileAttachment[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const {
    messages,
    isLoading,
    sendMessage,
    handleQuickReply,
    clearMessages,
    setInitialMessages,
    updateConversationId,
    conversationId,
  } = useChat({ customerId, phone });

  // Save chat modal state
  const [showSaveChatModal, setShowSaveChatModal] = useState(false);
  const [savePhoneInput, setSavePhoneInput] = useState('');
  const [savingChat, setSavingChat] = useState(false);

  // Check existing session on mount
  useEffect(() => {
    const session = localStorage.getItem('nova_session');
    if (session) {
      try {
        const data = JSON.parse(session);
        if (data.customerId && data.phone) {
          setCustomerId(data.customerId);
          setPhone(data.phone);
          setCustomerName(data.name);
          setAuthStep('done');
          if (data.conversationId) {
            updateConversationId(data.conversationId);
          }
        }
      } catch {
        // Invalid session - stay in guest mode
      }
    }
    // Stay in guest mode if no session
  }, [updateConversationId]);

  // Show login prompt after a few guest messages
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);
  useEffect(() => {
    // Show login prompt after 3 guest messages
    if (authStep === 'guest' && messages.filter(m => m.role === 'user').length >= 3 && !showLoginPrompt) {
      setShowLoginPrompt(true);
    }
  }, [messages, authStep, showLoginPrompt]);

  // Auto scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Focus input when ready to chat (guest or done)
  useEffect(() => {
    if (authStep === 'done' || authStep === 'guest') {
      inputRef.current?.focus();
    }
  }, [authStep]);

  // ═══════════════════════════════════════════════════════════════════════════════
  // Auth handlers
  // ═══════════════════════════════════════════════════════════════════════════════

  const formatPhone = (value: string) => {
    const cleaned = value.replace(/\D/g, '');
    if (cleaned.length <= 4) return cleaned;
    if (cleaned.length <= 7) return `${cleaned.slice(0, 4)} ${cleaned.slice(4)}`;
    return `${cleaned.slice(0, 4)} ${cleaned.slice(4, 7)} ${cleaned.slice(7, 10)}`;
  };

  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');

    const cleanedPhone = phoneInput.replace(/\D/g, '');
    if (cleanedPhone.length < 10) {
      setAuthError('Số điện thoại không hợp lệ');
      return;
    }

    setAuthLoading(true);
    try {
      const response = await authApi.checkPhone(cleanedPhone);
      if (response.success) {
        const { customerId: cid, hasPin, name } = response.data;
        setCustomerId(cid);
        setPhone(cleanedPhone);
        setCustomerName(name);
        setAuthStep(hasPin ? 'verify_pin' : 'create_pin');
      } else {
        setAuthError(response.message || 'Có lỗi xảy ra');
      }
    } catch (err) {
      const error = err as AxiosError<{ message?: string }>;
      setAuthError(error.response?.data?.message || 'Lỗi kết nối');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleCreatePin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');

    if (pin.length !== 6 || !/^\d{6}$/.test(pin)) {
      setAuthError('PIN phải có đúng 6 chữ số');
      return;
    }
    if (pin !== confirmPin) {
      setAuthError('Mã PIN không khớp');
      return;
    }

    setAuthLoading(true);
    try {
      const response = await authApi.createPin(customerId, pin);
      if (response.success) {
        localStorage.setItem('nova_session', JSON.stringify({ customerId, phone, name: customerName }));
        setAuthStep('done');
        setPin('');
        setConfirmPin('');
      } else {
        setAuthError(response.message || 'Không thể tạo PIN');
      }
    } catch (err) {
      const error = err as AxiosError<{ message?: string }>;
      setAuthError(error.response?.data?.message || 'Lỗi kết nối');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleVerifyPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');

    if (pin.length !== 6) {
      setAuthError('PIN phải có đúng 6 chữ số');
      return;
    }

    setAuthLoading(true);
    try {
      const frontendSessionId = 'web-' + Date.now();
      const response = await authApi.verifyPin(customerId, pin, frontendSessionId);

      if (response.success) {
        localStorage.setItem('nova_session', JSON.stringify({
          customerId,
          phone,
          sessionId: response.data.sessionId,
          expiresAt: response.data.expiresAt,
          name: customerName,
          conversationId: response.data.conversationId,
        }));

        if (response.data.chatHistory && response.data.chatHistory.length > 0) {
          const historyMessages = response.data.chatHistory.map((msg: any) => ({
            id: msg.id || `hist-${Date.now()}-${Math.random()}`,
            role: msg.role === 'customer' ? 'user' : msg.role,
            content: msg.content,
            timestamp: new Date(msg.createdAt || Date.now()),
            products: msg.metadata?.products,
            quickReplies: msg.metadata?.quickReplies,
          }));

          setInitialMessages([
            {
              id: 'welcome-back',
              role: 'assistant',
              content: `Chào mừng ${customerName || 'bạn'} quay lại! Đây là lịch sử trò chuyện trước. Mình có thể giúp gì thêm không?`,
              timestamp: new Date(),
            },
            ...historyMessages,
          ], response.data.conversationId);
        } else if (response.data.conversationId) {
          updateConversationId(response.data.conversationId);
        }

        setAuthStep('done');
        setPin('');
      } else {
        setAuthError(response.message || 'Mã PIN không đúng');
        setPin('');
      }
    } catch (err) {
      const error = err as AxiosError<{ message?: string }>;
      if (error.response?.status === 423) {
        setAuthError('Tài khoản tạm khóa 30 phút do nhập sai nhiều lần');
      } else {
        setAuthError(error.response?.data?.message || 'Mã PIN không đúng');
      }
      setPin('');
    } finally {
      setAuthLoading(false);
    }
  };

  const handlePinChange = (value: string, setter: (v: string) => void) => {
    const cleaned = value.replace(/\D/g, '').slice(0, 6);
    setter(cleaned);
  };

  const handleLogout = () => {
    localStorage.removeItem('nova_session');
    setAuthStep('phone');
    setPhoneInput('');
    setPin('');
    setConfirmPin('');
    setCustomerId('');
    setPhone('');
    setCustomerName(null);
    setAuthError('');
    clearMessages();
  };

  const handleBack = () => {
    // Go back to guest mode if coming from login flow
    setAuthStep('guest');
    setPin('');
    setConfirmPin('');
    setPhoneInput('');
    setAuthError('');
  };

  // ═══════════════════════════════════════════════════════════════════════════════
  // Close handlers - show save modal for guest users with messages
  // ═══════════════════════════════════════════════════════════════════════════════

  const handleCloseClick = () => {
    // Show save modal for guest users who have had a conversation
    const userMessages = messages.filter(m => m.role === 'user');
    if (authStep === 'guest' && userMessages.length >= 1 && conversationId) {
      setShowSaveChatModal(true);
    } else {
      onClose();
    }
  };

  const handleSaveAndClose = async () => {
    if (!savePhoneInput.trim() || !conversationId) {
      onClose();
      return;
    }

    setSavingChat(true);
    try {
      const cleanedPhone = savePhoneInput.replace(/\D/g, '');
      if (cleanedPhone.length >= 10) {
        await chatApi.linkPhoneToConversation(conversationId, cleanedPhone);
      }
    } catch (error) {
      console.error('Failed to save phone:', error);
    } finally {
      setSavingChat(false);
      setShowSaveChatModal(false);
      onClose();
    }
  };

  const handleSkipSave = () => {
    setShowSaveChatModal(false);
    onClose();
  };

  // ═══════════════════════════════════════════════════════════════════════════════
  // Chat handlers
  // ═══════════════════════════════════════════════════════════════════════════════

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim() || pendingFiles.length > 0) {
      sendMessage(input, pendingFiles.length > 0 ? pendingFiles : undefined);
      setInput('');
      setPendingFiles([]);
    }
  };

  const handleFilesUploaded = (files: FileAttachment[]) => {
    setPendingFiles((prev) => [...prev, ...files].slice(0, 5));
    setIsUploading(false);
  };

  const handleRemoveFile = (fileId: string) => {
    setPendingFiles((prev) => prev.filter((f) => f.id !== fileId));
  };

  const lastMessage = messages[messages.length - 1];

  // ═══════════════════════════════════════════════════════════════════════════════
  // Render Auth Screens
  // ═══════════════════════════════════════════════════════════════════════════════

  const renderAuthScreen = () => {
    if (authStep === 'phone') {
      return (
        <div className="flex-1 flex flex-col items-center justify-center p-6">
          <button
            onClick={handleBack}
            className="absolute top-4 left-4 p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div className="w-16 h-16 bg-indigo-100 rounded-2xl flex items-center justify-center mb-6">
            <Phone className="w-8 h-8 text-indigo-600" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Đăng nhập</h2>
          <p className="text-gray-500 text-sm text-center mb-8">
            Nhập SĐT để lưu lịch sử và nhận hỗ trợ tốt hơn
          </p>

          <form onSubmit={handlePhoneSubmit} className="w-full max-w-xs space-y-4">
            <div className="relative">
              <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="tel"
                value={formatPhone(phoneInput)}
                onChange={(e) => setPhoneInput(e.target.value.replace(/\D/g, '').slice(0, 11))}
                placeholder="Số điện thoại của bạn"
                className="w-full pl-12 pr-4 py-3.5 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                disabled={authLoading}
                autoFocus
              />
            </div>

            {authError && (
              <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 px-4 py-2.5 rounded-lg">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={phoneInput.replace(/\D/g, '').length < 10 || authLoading}
              className="w-full py-3.5 bg-indigo-600 text-white font-medium rounded-xl hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
            >
              {authLoading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  Tiếp tục
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <button
            onClick={handleBack}
            className="mt-6 text-sm text-gray-500 hover:text-gray-700 transition-colors"
          >
            Bỏ qua, chat ngay
          </button>
        </div>
      );
    }

    if (authStep === 'create_pin') {
      return (
        <div className="flex-1 flex flex-col items-center justify-center p-6">
          <button
            onClick={handleBack}
            className="absolute top-4 left-4 p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div className="w-16 h-16 bg-green-100 rounded-2xl flex items-center justify-center mb-6">
            <Lock className="w-8 h-8 text-green-600" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Tạo mã PIN</h2>
          <p className="text-gray-500 text-sm text-center mb-8">
            Tạo mã PIN 6 số để bảo vệ lịch sử trò chuyện của bạn
          </p>

          <form onSubmit={handleCreatePin} className="w-full max-w-xs space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Mã PIN</label>
              <div className="relative">
                <input
                  type={showPin ? 'text' : 'password'}
                  value={pin}
                  onChange={(e) => handlePinChange(e.target.value, setPin)}
                  placeholder="••••••"
                  className="w-full px-4 py-3.5 bg-gray-50 border border-gray-200 rounded-xl text-center text-xl tracking-[0.5em] font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                  maxLength={6}
                  disabled={authLoading}
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowPin(!showPin)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPin ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Xác nhận PIN</label>
              <input
                type={showPin ? 'text' : 'password'}
                value={confirmPin}
                onChange={(e) => handlePinChange(e.target.value, setConfirmPin)}
                placeholder="••••••"
                className="w-full px-4 py-3.5 bg-gray-50 border border-gray-200 rounded-xl text-center text-xl tracking-[0.5em] font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                maxLength={6}
                disabled={authLoading}
              />
            </div>

            {authError && (
              <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 px-4 py-2.5 rounded-lg">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={pin.length !== 6 || confirmPin.length !== 6 || authLoading}
              className="w-full py-3.5 bg-indigo-600 text-white font-medium rounded-xl hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
            >
              {authLoading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                'Tạo PIN và bắt đầu'
              )}
            </button>
          </form>
        </div>
      );
    }

    if (authStep === 'verify_pin') {
      return (
        <div className="flex-1 flex flex-col items-center justify-center p-6">
          <button
            onClick={handleBack}
            className="absolute top-4 left-4 p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div className="w-16 h-16 bg-indigo-100 rounded-2xl flex items-center justify-center mb-6">
            <Lock className="w-8 h-8 text-indigo-600" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Nhập mã PIN</h2>
          <p className="text-gray-500 text-sm text-center mb-2">
            {formatPhone(phone)}
          </p>
          {customerName && (
            <p className="text-indigo-600 font-medium mb-6">{customerName}</p>
          )}

          <form onSubmit={handleVerifyPin} className="w-full max-w-xs space-y-4">
            <div className="relative">
              <input
                type={showPin ? 'text' : 'password'}
                value={pin}
                onChange={(e) => handlePinChange(e.target.value, setPin)}
                placeholder="••••••"
                className="w-full px-4 py-4 bg-gray-50 border border-gray-200 rounded-xl text-center text-2xl tracking-[0.5em] font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                maxLength={6}
                disabled={authLoading}
                autoFocus
              />
              <button
                type="button"
                onClick={() => setShowPin(!showPin)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showPin ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>

            {authError && (
              <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 px-4 py-2.5 rounded-lg">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={pin.length !== 6 || authLoading}
              className="w-full py-3.5 bg-indigo-600 text-white font-medium rounded-xl hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
            >
              {authLoading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                'Xác nhận'
              )}
            </button>
          </form>
        </div>
      );
    }

    return null;
  };

  // ═══════════════════════════════════════════════════════════════════════════════
  // Main Render
  // ═══════════════════════════════════════════════════════════════════════════════

  // Embedded mode has different container styles
  const containerClass = embedded
    ? "w-full h-full bg-white flex flex-col overflow-hidden"
    : "w-[380px] h-[600px] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-gray-100";

  return (
    <div className={containerClass}>
      {/* Header */}
      <div className="bg-white border-b border-gray-100 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center">
              <Bot className="w-5 h-5 text-white" />
            </div>
            <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 rounded-full border-2 border-white" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900 text-sm">Nova AI</h3>
            <p className="text-xs text-gray-500">
              {authStep === 'done' && customerName
                ? customerName
                : 'Trợ lý tư vấn'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {authStep === 'guest' && (
            <button
              onClick={() => setAuthStep('phone')}
              className="px-3 py-1.5 text-xs font-medium text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors flex items-center gap-1"
              title="Đăng nhập"
            >
              <Phone className="w-3 h-3" />
              Đăng nhập
            </button>
          )}
          {authStep === 'done' && (
            <button
              onClick={handleLogout}
              className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              title="Đăng xuất"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={handleCloseClick}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Save Chat Modal - shown when guest closes chat */}
      {showSaveChatModal && (
        <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl">
            <div className="w-14 h-14 bg-indigo-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Save className="w-7 h-7 text-indigo-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 text-center mb-2">
              Lưu cuộc trò chuyện?
            </h3>
            <p className="text-sm text-gray-500 text-center mb-5">
              Nhập SĐT để lưu lịch sử chat và nhận hỗ trợ tốt hơn trong lần tới
            </p>

            <div className="relative mb-4">
              <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="tel"
                value={formatPhone(savePhoneInput)}
                onChange={(e) => setSavePhoneInput(e.target.value.replace(/\D/g, '').slice(0, 11))}
                placeholder="Số điện thoại của bạn"
                className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                autoFocus
                disabled={savingChat}
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleSkipSave}
                disabled={savingChat}
                className="flex-1 py-3 text-gray-700 font-medium rounded-xl hover:bg-gray-100 transition-colors disabled:opacity-50"
              >
                Bỏ qua
              </button>
              <button
                onClick={handleSaveAndClose}
                disabled={savingChat || savePhoneInput.replace(/\D/g, '').length < 10}
                className="flex-1 py-3 bg-indigo-600 text-white font-medium rounded-xl hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
              >
                {savingChat ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    Lưu
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Content */}
      {authStep !== 'done' && authStep !== 'guest' ? (
        <div className="flex-1 relative">
          {renderAuthScreen()}
        </div>
      ) : (
        <>
          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50">
            {/* Login prompt banner for guest users */}
            {authStep === 'guest' && showLoginPrompt && (
              <div className="bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-100 rounded-xl p-3 mb-2">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-indigo-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Phone className="w-4 h-4 text-indigo-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-700">
                      <span className="font-medium">Đăng nhập SĐT</span> để lưu lịch sử chat
                    </p>
                  </div>
                  <button
                    onClick={() => setAuthStep('phone')}
                    className="px-3 py-1.5 bg-indigo-600 text-white text-xs font-medium rounded-lg hover:bg-indigo-700 transition-colors flex-shrink-0"
                  >
                    Đăng nhập
                  </button>
                  <button
                    onClick={() => setShowLoginPrompt(false)}
                    className="p-1 text-gray-400 hover:text-gray-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Welcome message when no messages */}
            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center h-full text-center px-6">
                <div className="w-14 h-14 bg-indigo-100 rounded-2xl flex items-center justify-center mb-4">
                  <MessageSquare className="w-7 h-7 text-indigo-600" />
                </div>
                <h4 className="text-gray-900 font-medium mb-1">
                  Xin chào{customerName ? `, ${customerName}` : ''}!
                </h4>
                <p className="text-gray-500 text-sm leading-relaxed mb-6">
                  Mình là Nova, trợ lý tư vấn của shop. Bạn cần hỗ trợ gì nào?
                </p>
                <div className="flex flex-wrap gap-2 justify-center">
                  <button
                    onClick={() => sendMessage('Tôi muốn xem sản phẩm')}
                    className="px-4 py-2 bg-white border border-gray-200 rounded-full text-sm text-gray-700 hover:bg-gray-50 hover:border-gray-300 transition-all"
                  >
                    Xem sản phẩm
                  </button>
                  <button
                    onClick={() => sendMessage('Tư vấn cho tôi')}
                    className="px-4 py-2 bg-white border border-gray-200 rounded-full text-sm text-gray-700 hover:bg-gray-50 hover:border-gray-300 transition-all"
                  >
                    Tư vấn mua hàng
                  </button>
                </div>
                {/* Guest mode hint */}
                {authStep === 'guest' && (
                  <button
                    onClick={() => setAuthStep('phone')}
                    className="mt-4 text-xs text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
                  >
                    <Phone className="w-3 h-3" />
                    Đăng nhập để lưu lịch sử
                  </button>
                )}
              </div>
            )}

            {messages.map((message) => (
              <div key={message.id}>
                <ChatMessage message={message} />
                {message.products && message.products.length > 0 && (
                  <div className="mt-2 ml-10 space-y-2">
                    {message.products.map((product) => (
                      <ProductCard key={product.id || product.sku} product={product} />
                    ))}
                  </div>
                )}
              </div>
            ))}

            {/* Typing indicator */}
            {isLoading && (
              <div className="flex items-start gap-2">
                <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center flex-shrink-0">
                  <Bot className="w-4 h-4 text-white" />
                </div>
                <div className="bg-white rounded-2xl rounded-tl-md px-4 py-3 shadow-sm">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Replies */}
          {lastMessage?.quickReplies && lastMessage.quickReplies.length > 0 && (
            <QuickReplies replies={lastMessage.quickReplies} onSelect={handleQuickReply} />
          )}

          {/* Input */}
          <div className="p-4 bg-white border-t border-gray-100">
            {pendingFiles.length > 0 && (
              <div className="mb-3">
                <FilePreview files={pendingFiles} onRemove={handleRemoveFile} />
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex items-center gap-2">
              <FileUpload
                onFilesUploaded={handleFilesUploaded}
                onUploadStart={() => setIsUploading(true)}
                disabled={isLoading || isUploading}
                maxFiles={5 - pendingFiles.length}
              />

              <div className="flex-1 relative">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value.slice(0, 500))}
                  placeholder={pendingFiles.length > 0 ? 'Thêm mô tả...' : 'Nhập tin nhắn...'}
                  disabled={isUploading}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent disabled:opacity-50 text-gray-900 placeholder:text-gray-400 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={(!input.trim() && pendingFiles.length === 0) || isLoading || isUploading}
                className="p-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Send className="w-5 h-5" />
              </button>
            </form>
          </div>
        </>
      )}
    </div>
  );
}
