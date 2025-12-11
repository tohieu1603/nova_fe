'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  MessageSquare,
  Cpu,
  DollarSign,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  Users,
  TrendingUp,
  BarChart3,
  Zap,
  Eye,
} from 'lucide-react';
import { api } from '@/lib/api';
import toast from 'react-hot-toast';
import AdminLayout from '@/components/admin/AdminLayout';

interface DashboardStats {
  conversations: {
    today: number;
    yesterday: number;
    total: number;
    trend_percent: number;
  };
  messages: {
    today: number;
    total: number;
    avg_per_conversation: number;
  };
  customers: {
    active_today: number;
    total: number;
  };
  ai_performance: {
    requests_today: number;
    tokens_today: number;
    cost_today_usd: number;
    avg_response_time_ms: number;
    success_rate: number;
    requests_month: number;
    tokens_month: number;
    cost_month_usd: number;
  };
  orders: {
    today: number;
    revenue_today: number;
    month: number;
    revenue_month: number;
  };
  intent_distribution: Record<string, number>;
  sentiment_distribution: Record<string, number>;
}

interface RecentConversation {
  id: string;
  customer_name: string;
  customer_phone: string | null;
  channel: string;
  status: string;
  intent: string | null;
  sentiment: string | null;
  message_count: number;
  last_message: string | null;
  created_at: string;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentConversations, setRecentConversations] = useState<RecentConversation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [statsRes, convRes] = await Promise.all([
        api.get('/admin/dashboard/stats'),
        api.get('/admin/dashboard/recent-conversations?limit=10'),
      ]);
      setStats(statsRes.data.data);
      setRecentConversations(convRes.data.data || []);
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
      toast.error('Khong the tai du lieu dashboard');
    } finally {
      setLoading(false);
    }
  };

  const formatNumber = (num: number | undefined | null) => {
    const n = num ?? 0;
    if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
    if (n >= 1000) return (n / 1000).toFixed(1) + 'K';
    return n.toLocaleString();
  };

  const getIntentBadge = (intent: string | null) => {
    if (!intent) return 'bg-gray-100 text-gray-600';
    const colors: Record<string, string> = {
      greeting: 'bg-blue-50 text-blue-700',
      product_inquiry: 'bg-green-50 text-green-700',
      order: 'bg-purple-50 text-purple-700',
      complaint: 'bg-red-50 text-red-700',
      faq: 'bg-amber-50 text-amber-700',
      other: 'bg-gray-100 text-gray-700',
    };
    return colors[intent] || 'bg-gray-100 text-gray-600';
  };

  const getSentimentBadge = (sentiment: string | null) => {
    if (!sentiment) return 'bg-gray-100 text-gray-600';
    const colors: Record<string, string> = {
      positive: 'bg-emerald-50 text-emerald-700',
      neutral: 'bg-gray-100 text-gray-600',
      negative: 'bg-red-50 text-red-700',
    };
    return colors[sentiment] || 'bg-gray-100 text-gray-600';
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);

    if (diffMins < 60) return `${diffMins} phut truoc`;
    if (diffHours < 24) return `${diffHours} gio truoc`;
    return date.toLocaleDateString('vi-VN');
  };

  return (
    <AdminLayout
      title="Dashboard"
      subtitle="Tong quan hoat dong kinh doanh"
      actions={
        <Link
          href="/admin/analytics"
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-medium hover:bg-indigo-700 transition-colors"
        >
          <BarChart3 className="w-4 h-4" />
          Analytics
        </Link>
      }
    >
      {loading ? (
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="mt-4 text-gray-500">Dang tai du lieu...</p>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Main Stats */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* Conversations Card */}
            <div className="bg-white rounded-2xl p-5 border border-gray-100 hover:shadow-lg transition-shadow">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">Hoi thoai hom nay</p>
                  <div className="flex items-baseline gap-2 mt-2">
                    <p className="text-3xl font-bold text-gray-900">
                      {stats?.conversations.today || 0}
                    </p>
                    <span className={`flex items-center text-sm font-medium ${
                      (stats?.conversations.trend_percent || 0) >= 0 ? 'text-emerald-600' : 'text-red-600'
                    }`}>
                      {(stats?.conversations.trend_percent || 0) >= 0 ? (
                        <ArrowUpRight className="w-4 h-4" />
                      ) : (
                        <ArrowDownRight className="w-4 h-4" />
                      )}
                      {Math.abs(stats?.conversations.trend_percent || 0)}%
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 mt-1">
                    Tong: {formatNumber(stats?.conversations.total || 0)}
                  </p>
                </div>
                <div className="w-12 h-12 bg-indigo-100 rounded-xl flex items-center justify-center">
                  <MessageSquare className="w-6 h-6 text-indigo-600" />
                </div>
              </div>
            </div>

            {/* AI Requests Card */}
            <div className="bg-white rounded-2xl p-5 border border-gray-100 hover:shadow-lg transition-shadow">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">AI Requests</p>
                  <div className="flex items-baseline gap-2 mt-2">
                    <p className="text-3xl font-bold text-gray-900">
                      {formatNumber(stats?.ai_performance.requests_today || 0)}
                    </p>
                  </div>
                  <p className="text-xs text-gray-400 mt-1">
                    {formatNumber(stats?.ai_performance.tokens_today || 0)} tokens
                  </p>
                </div>
                <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
                  <Cpu className="w-6 h-6 text-purple-600" />
                </div>
              </div>
            </div>

            {/* AI Cost Card */}
            <div className="bg-white rounded-2xl p-5 border border-gray-100 hover:shadow-lg transition-shadow">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">Chi phi AI</p>
                  <div className="flex items-baseline gap-2 mt-2">
                    <p className="text-3xl font-bold text-gray-900">
                      ${(stats?.ai_performance.cost_today_usd || 0).toFixed(4)}
                    </p>
                  </div>
                  <p className="text-xs text-gray-400 mt-1">
                    Thang nay: ${(stats?.ai_performance.cost_month_usd || 0).toFixed(2)}
                  </p>
                </div>
                <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center">
                  <DollarSign className="w-6 h-6 text-emerald-600" />
                </div>
              </div>
            </div>

            {/* Response Time Card */}
            <div className="bg-white rounded-2xl p-5 border border-gray-100 hover:shadow-lg transition-shadow">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">Response Time</p>
                  <div className="flex items-baseline gap-2 mt-2">
                    <p className="text-3xl font-bold text-gray-900">
                      {stats?.ai_performance.avg_response_time_ms || 0}
                    </p>
                    <span className="text-sm text-gray-500">ms</span>
                  </div>
                  <div className="flex items-center gap-1 mt-1">
                    <Zap className="w-3 h-3 text-emerald-500" />
                    <p className="text-xs text-emerald-600 font-medium">
                      {stats?.ai_performance.success_rate || 100}% thanh cong
                    </p>
                  </div>
                </div>
                <div className="w-12 h-12 bg-amber-100 rounded-xl flex items-center justify-center">
                  <Clock className="w-6 h-6 text-amber-600" />
                </div>
              </div>
            </div>
          </div>

          {/* Secondary Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl p-4 border border-gray-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-gray-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">
                    {formatNumber(stats?.conversations.total || 0)}
                  </p>
                  <p className="text-xs text-gray-500">Tong hoi thoai</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl p-4 border border-gray-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                  <MessageSquare className="w-5 h-5 text-gray-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">
                    {stats?.messages.today || 0}
                  </p>
                  <p className="text-xs text-gray-500">Tin nhan hom nay</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl p-4 border border-gray-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                  <Users className="w-5 h-5 text-gray-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">
                    {stats?.customers.total || 0}
                  </p>
                  <p className="text-xs text-gray-500">Khach hang</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl p-4 border border-gray-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                  <BarChart3 className="w-5 h-5 text-gray-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">
                    {(stats?.messages.avg_per_conversation || 0).toFixed(1)}
                  </p>
                  <p className="text-xs text-gray-500">Msg/Conversation</p>
                </div>
              </div>
            </div>
          </div>

          {/* Recent Conversations */}
          <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
            <div className="p-5 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Hoi thoai gan day</h2>
                <p className="text-sm text-gray-500">10 cuoc tro chuyen moi nhat</p>
              </div>
              <Link
                href="/admin/conversations"
                className="flex items-center gap-1.5 text-sm text-indigo-600 hover:text-indigo-700 font-medium"
              >
                Xem tat ca
                <ArrowUpRight className="w-4 h-4" />
              </Link>
            </div>

            {recentConversations.length === 0 ? (
              <div className="p-12 text-center">
                <MessageSquare className="w-12 h-12 text-gray-300 mx-auto" />
                <p className="mt-4 text-gray-500">Chua co hoi thoai nao</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-50">
                {recentConversations.map((conv) => (
                  <div
                    key={conv.id}
                    className="p-4 hover:bg-gray-50 transition-colors group"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center flex-shrink-0">
                          <span className="text-white text-sm font-semibold">
                            {conv.customer_name?.charAt(0)?.toUpperCase() || '?'}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-medium text-gray-900">{conv.customer_name}</p>
                            {conv.intent && (
                              <span className={`px-2 py-0.5 text-xs rounded-full font-medium ${getIntentBadge(conv.intent)}`}>
                                {conv.intent.replace(/_/g, ' ')}
                              </span>
                            )}
                            {conv.sentiment && (
                              <span className={`px-2 py-0.5 text-xs rounded-full font-medium ${getSentimentBadge(conv.sentiment)}`}>
                                {conv.sentiment}
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-gray-500 mt-0.5 truncate max-w-md">
                            {conv.last_message || 'Khong co tin nhan'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 flex-shrink-0">
                        <div className="text-right">
                          <span
                            className={`inline-flex px-2.5 py-1 text-xs rounded-lg font-medium ${
                              conv.status === 'active'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-gray-100 text-gray-600'
                            }`}
                          >
                            {conv.status}
                          </span>
                          <p className="text-xs text-gray-400 mt-1">
                            {conv.message_count} msg • {formatTime(conv.created_at)}
                          </p>
                        </div>
                        <Link
                          href={`/admin/conversations/${conv.id}`}
                          className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg opacity-0 group-hover:opacity-100 transition-all"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
