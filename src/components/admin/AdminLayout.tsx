'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  BookOpen,
  BarChart3,
  Target,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Bell,
  Search,
  Bot,
  LogOut,
  Coins,
  ShieldCheck,
  MessageCircle,
  History,
  FileSpreadsheet,
  AlertTriangle,
  X,
  ExternalLink,
  Clock,
} from 'lucide-react';
import { api, adminAuthApi, takeoverApi, TakeoverRequest } from '@/lib/api';
import toast from 'react-hot-toast';

interface AdminLayoutProps {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
}

const menuItems = [
  { icon: LayoutDashboard, label: 'Dashboard', href: '/admin' },
  { icon: MessageCircle, label: 'Live Chat', href: '/admin/live-chat', highlight: true },
  { icon: History, label: 'Chat History', href: '/admin/chat-history' },
  { icon: FileSpreadsheet, label: 'Import SĐT', href: '/admin/import-phones' },
  { icon: BarChart3, label: 'Analytics', href: '/admin/analytics' },
  { icon: Target, label: 'Sales Funnel', href: '/admin/funnel' },
  { icon: Coins, label: 'Token Usage', href: '/admin/token-usage' },
  { icon: Users, label: 'Customers', href: '/admin/users' },
  { icon: ShieldCheck, label: 'Admin Users', href: '/admin/admin-users' },
  { icon: BookOpen, label: 'Knowledge Base', href: '/admin/knowledge' },
];

export default function AdminLayout({ children, title, subtitle, actions }: AdminLayoutProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [reindexing, setReindexing] = useState(false);
  const [admin, setAdmin] = useState<{ username?: string; full_name?: string } | null>(null);
  const [checking, setChecking] = useState(true);

  // Takeover notifications state
  const [takeoverRequests, setTakeoverRequests] = useState<TakeoverRequest[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [lastSeenCount, setLastSeenCount] = useState(0);
  const notificationRef = useRef<HTMLDivElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  // Play notification sound using Web Audio API
  const playNotificationSound = useCallback(() => {
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as typeof window & { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      }
      const ctx = audioContextRef.current;

      // Create oscillator for bell-like sound
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime); // A5 note
      osc.frequency.setValueAtTime(660, ctx.currentTime + 0.1); // E5 note

      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);

      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.3);
    } catch {
      // Ignore audio errors
    }
  }, []);

  // Fetch takeover requests
  const fetchTakeoverRequests = useCallback(async () => {
    try {
      const response = await takeoverApi.listRequests('pending');
      if (response.success) {
        const newRequests = response.requests || [];

        // Play sound if new requests arrived
        if (newRequests.length > lastSeenCount && lastSeenCount > 0) {
          playNotificationSound();
          // Show toast for new requests
          const newCount = newRequests.length - lastSeenCount;
          toast(`${newCount} khach hang moi can ho tro!`, {
            icon: '🔔',
            duration: 5000,
          });
        }

        setTakeoverRequests(newRequests);
      }
    } catch (error) {
      console.error('Failed to fetch takeover requests:', error);
    }
  }, [lastSeenCount, playNotificationSound]);

  // Check auth on mount
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const result = await adminAuthApi.verify();
        if (result.success) {
          setAdmin({ username: result.username, full_name: result.full_name });
        } else {
          router.replace('/admin/login');
          return;
        }
      } catch {
        router.replace('/admin/login');
        return;
      }
      setChecking(false);
    };
    checkAuth();
  }, [router]);

  // Poll for takeover requests every 5 seconds for faster response
  useEffect(() => {
    if (!checking && admin) {
      fetchTakeoverRequests();
      const interval = setInterval(fetchTakeoverRequests, 5000);
      return () => clearInterval(interval);
    }
  }, [checking, admin, fetchTakeoverRequests]);

  // Close notification dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Update last seen count when opening notifications
  useEffect(() => {
    if (showNotifications) {
      setLastSeenCount(takeoverRequests.length);
    }
  }, [showNotifications, takeoverRequests.length]);

  // Handle acknowledge/dismiss takeover request
  const handleAcknowledge = async (requestId: number) => {
    try {
      await takeoverApi.acknowledge(requestId);
      toast.success('Da nhan yeu cau');
      fetchTakeoverRequests();
    } catch {
      toast.error('Loi khi nhan yeu cau');
    }
  };

  const handleDismiss = async (requestId: number) => {
    try {
      await takeoverApi.dismiss(requestId, 'Dismissed from notification');
      toast.success('Da bo qua');
      fetchTakeoverRequests();
    } catch {
      toast.error('Loi khi bo qua');
    }
  };

  const handleViewConversation = (conversationId: string) => {
    setShowNotifications(false);
    router.push(`/admin/live-chat?conversation=${conversationId}`);
  };

  // Get severity color
  const getSeverityColor = (score: number) => {
    if (score >= 0.85) return 'text-red-600 bg-red-50';
    if (score >= 0.7) return 'text-orange-600 bg-orange-50';
    if (score >= 0.5) return 'text-yellow-600 bg-yellow-50';
    return 'text-gray-600 bg-gray-50';
  };

  // Format time ago
  const timeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return 'Vua xong';
    if (diffMins < 60) return `${diffMins} phut truoc`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours} gio truoc`;
    return `${Math.floor(diffHours / 24)} ngay truoc`;
  };

  const handleLogout = async () => {
    try {
      await adminAuthApi.logout();
      toast.success('Logged out');
      router.replace('/admin/login');
    } catch {
      toast.error('Logout failed');
    }
  };

  const handleReindex = async () => {
    setReindexing(true);
    try {
      await api.post('/knowledge/reindex');
      toast.success('Reindex hoan tat!');
    } catch {
      toast.error('Reindex that bai');
    } finally {
      setReindexing(false);
    }
  };

  const isActive = (href: string) => {
    if (href === '/admin') return pathname === '/admin';
    return pathname.startsWith(href);
  };

  // Show loading while checking auth
  if (checking) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="mt-4 text-gray-500">Verifying session...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 h-full bg-white border-r border-gray-200 z-40 transition-all duration-300 ${
          sidebarCollapsed ? 'w-20' : 'w-64'
        }`}
      >
        {/* Logo */}
        <div className={`h-16 flex items-center border-b border-gray-100 ${sidebarCollapsed ? 'px-4 justify-center' : 'px-6'}`}>
          <Link href="/admin" className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center flex-shrink-0">
              <Bot className="w-5 h-5 text-white" />
            </div>
            {!sidebarCollapsed && (
              <div>
                <h1 className="text-lg font-bold text-gray-900">Nova Admin</h1>
                <p className="text-xs text-gray-500">AI Sales Platform</p>
              </div>
            )}
          </Link>
        </div>

        {/* Navigation */}
        <nav className={`flex-1 py-4 ${sidebarCollapsed ? 'px-2' : 'px-3'}`}>
          <div className="space-y-1">
            {menuItems.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group ${
                    active
                      ? 'bg-indigo-50 text-indigo-600'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  } ${sidebarCollapsed ? 'justify-center' : ''}`}
                  title={sidebarCollapsed ? item.label : undefined}
                >
                  <item.icon className={`w-5 h-5 flex-shrink-0 ${active ? 'text-indigo-600' : 'text-gray-400 group-hover:text-gray-600'}`} />
                  {!sidebarCollapsed && (
                    <span className="font-medium text-sm">{item.label}</span>
                  )}
                </Link>
              );
            })}
          </div>
        </nav>

        {/* Bottom Actions */}
        <div className={`border-t border-gray-100 p-3 ${sidebarCollapsed ? 'px-2' : 'px-3'}`}>
          <button
            onClick={handleReindex}
            disabled={reindexing}
            className={`w-full flex items-center gap-2 px-3 py-2.5 text-gray-600 hover:bg-gray-50 rounded-xl transition-colors disabled:opacity-50 ${
              sidebarCollapsed ? 'justify-center' : ''
            }`}
            title={sidebarCollapsed ? 'Reindex AI' : undefined}
          >
            <RefreshCw className={`w-5 h-5 ${reindexing ? 'animate-spin' : ''}`} />
            {!sidebarCollapsed && (
              <span className="text-sm font-medium">{reindexing ? 'Dang reindex...' : 'Reindex AI'}</span>
            )}
          </button>

          {/* Collapse Toggle */}
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className={`w-full flex items-center gap-2 px-3 py-2.5 text-gray-400 hover:text-gray-600 hover:bg-gray-50 rounded-xl transition-colors mt-1 ${
              sidebarCollapsed ? 'justify-center' : ''
            }`}
          >
            {sidebarCollapsed ? (
              <ChevronRight className="w-5 h-5" />
            ) : (
              <>
                <ChevronLeft className="w-5 h-5" />
                <span className="text-sm">Thu gon</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className={`transition-all duration-300 ${sidebarCollapsed ? 'ml-20' : 'ml-64'}`}>
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-gray-200 px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-4">
            {title && (
              <div>
                <h1 className="text-xl font-bold text-gray-900">{title}</h1>
                {subtitle && <p className="text-sm text-gray-500">{subtitle}</p>}
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            {/* Search */}
            <div className="relative hidden md:block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Tim kiem..."
                className="w-64 pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>

            {/* Notifications - Takeover Requests */}
            <div className="relative" ref={notificationRef}>
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className={`relative p-2 rounded-xl transition-colors ${
                  takeoverRequests.length > 0
                    ? 'text-red-500 hover:text-red-600 hover:bg-red-50 animate-pulse'
                    : 'text-gray-400 hover:text-gray-600 hover:bg-gray-50'
                }`}
              >
                <Bell className="w-5 h-5" />
                {takeoverRequests.length > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1.5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
                    {takeoverRequests.length}
                  </span>
                )}
              </button>

              {/* Notification Dropdown */}
              {showNotifications && (
                <div className="absolute right-0 top-12 w-96 bg-white rounded-2xl shadow-2xl border border-gray-200 z-50 overflow-hidden">
                  {/* Header */}
                  <div className="px-4 py-3 bg-gradient-to-r from-indigo-500 to-purple-600 text-white">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="w-5 h-5" />
                        <span className="font-semibold">Khach hang can ho tro</span>
                      </div>
                      <button
                        onClick={() => setShowNotifications(false)}
                        className="p-1 hover:bg-white/20 rounded-lg transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    {takeoverRequests.length > 0 && (
                      <p className="text-sm text-white/80 mt-1">
                        {takeoverRequests.length} yeu cau dang cho
                      </p>
                    )}
                  </div>

                  {/* Request List */}
                  <div className="max-h-80 overflow-y-auto">
                    {takeoverRequests.length === 0 ? (
                      <div className="p-8 text-center text-gray-500">
                        <Bell className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                        <p>Khong co yeu cau moi</p>
                      </div>
                    ) : (
                      takeoverRequests.map((request) => (
                        <div
                          key={request.id}
                          className="p-4 border-b border-gray-100 hover:bg-gray-50 transition-colors"
                        >
                          {/* Request Header */}
                          <div className="flex items-start justify-between mb-2">
                            <div className="flex items-center gap-2">
                              <span className={`px-2 py-1 rounded-full text-xs font-medium ${getSeverityColor(request.frustration_score)}`}>
                                {Math.round(request.frustration_score * 100)}% frustrated
                              </span>
                              <span className="text-xs text-gray-400 flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {timeAgo(request.created_at)}
                              </span>
                            </div>
                          </div>

                          {/* Customer Info */}
                          <div className="mb-2">
                            <p className="font-medium text-gray-900 text-sm">
                              {request.customer_name || 'Khach hang'}
                            </p>
                            <p className="text-xs text-gray-500">
                              {request.channel_type} - {request.channel_user_id?.slice(0, 12)}...
                            </p>
                          </div>

                          {/* Last Message Preview */}
                          <p className="text-sm text-gray-600 mb-3 line-clamp-2 italic">
                            &ldquo;{request.last_customer_message}&rdquo;
                          </p>

                          {/* Signals */}
                          {request.frustration_signals && request.frustration_signals.length > 0 && (
                            <div className="flex flex-wrap gap-1 mb-3">
                              {request.frustration_signals.slice(0, 3).map((signal, idx) => (
                                <span
                                  key={idx}
                                  className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded"
                                >
                                  {signal}
                                </span>
                              ))}
                            </div>
                          )}

                          {/* Actions */}
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleViewConversation(request.conversation_id)}
                              className="flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors"
                            >
                              <ExternalLink className="w-4 h-4" />
                              Xem & Ho tro
                            </button>
                            <button
                              onClick={() => handleAcknowledge(request.id)}
                              className="px-3 py-1.5 bg-green-100 text-green-700 text-sm font-medium rounded-lg hover:bg-green-200 transition-colors"
                            >
                              Nhan
                            </button>
                            <button
                              onClick={() => handleDismiss(request.id)}
                              className="px-3 py-1.5 bg-gray-100 text-gray-600 text-sm font-medium rounded-lg hover:bg-gray-200 transition-colors"
                            >
                              Bo qua
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Footer */}
                  {takeoverRequests.length > 0 && (
                    <div className="p-3 bg-gray-50 border-t border-gray-100">
                      <Link
                        href="/admin/live-chat"
                        className="block w-full text-center py-2 text-sm text-indigo-600 hover:text-indigo-700 font-medium"
                        onClick={() => setShowNotifications(false)}
                      >
                        Xem tat ca tren Live Chat
                      </Link>
                    </div>
                  )}
                </div>
              )}

            </div>

            {/* Actions */}
            {actions}

            {/* User Menu */}
            <div className="flex items-center gap-3 pl-3 border-l border-gray-200">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center">
                  <span className="text-white text-sm font-semibold">
                    {admin?.full_name?.[0]?.toUpperCase() || admin?.username?.[0]?.toUpperCase() || 'A'}
                  </span>
                </div>
                <span className="text-sm font-medium text-gray-700 hidden md:block">
                  {admin?.full_name || admin?.username || 'Admin'}
                </span>
              </div>
              <button
                onClick={handleLogout}
                className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors"
                title="Logout"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <div className="p-6">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
