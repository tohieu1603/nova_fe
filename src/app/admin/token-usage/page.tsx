'use client';

import React, { useEffect, useState } from 'react';
import {
  Users,
  Coins,
  TrendingUp,
  Shield,
  ShieldOff,
  RefreshCw,
  Search,
  Settings,
  ChevronDown,
  ChevronUp,
  Clock,
  DollarSign,
  AlertTriangle,
  Check,
  X,
  MessageSquare,
} from 'lucide-react';
import { api } from '@/lib/api';
import toast from 'react-hot-toast';
import AdminLayout from '@/components/admin/AdminLayout';

interface UserUsage {
  user_id: string;
  user_name: string | null;
  total_tokens: number;
  total_cost_usd: number;
  total_requests: number;
  tokens_today: number;
  last_active: string;
  is_blocked: boolean;
}

interface UsageSummary {
  total_users: number;
  total_tokens: number;
  total_cost_usd: number;
  total_requests: number;
}

interface UserDetail {
  user_id: string;
  channel: string;
  user_name: string | null;
  stats: {
    total_tokens: number;
    total_tokens_input: number;
    total_tokens_output: number;
    total_cost_usd: number;
    total_requests: number;
    chat_requests: number;
    failed_requests: number;
  };
  period_usage: {
    tokens_today: number;
    tokens_this_month: number;
    daily_limit: number;
    monthly_limit: number;
  };
  status: {
    is_active: boolean;
    is_blocked: boolean;
    blocked_reason: string | null;
  };
  timestamps: {
    first_seen: string;
    last_active: string;
  };
  recent_requests: Array<{
    created_at: string;
    tokens: number;
    cost_usd: number;
    intent: string | null;
    success: boolean;
    response_time_ms: number;
  }>;
}

export default function TokenUsagePage() {
  const [users, setUsers] = useState<UserUsage[]>([]);
  const [summary, setSummary] = useState<UsageSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUser, setSelectedUser] = useState<UserDetail | null>(null);
  const [showLimitModal, setShowLimitModal] = useState(false);
  const [limitForm, setLimitForm] = useState({ daily: 0, monthly: 0 });
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const res = await api.get('/external/usage', {
        headers: { 'X-API-Key': 'nova-zalo-key-2024' }
      });
      if (res.data.users) {
        setUsers(res.data.users);
        setSummary(res.data.summary);
      }
    } catch (error) {
      console.error('Failed to load users:', error);
      toast.error('Khong the tai danh sach nguoi dung');
    } finally {
      setLoading(false);
    }
  };

  const loadUserDetail = async (userId: string) => {
    try {
      const res = await api.get(`/external/usage/${userId}`, {
        headers: { 'X-API-Key': 'nova-zalo-key-2024' }
      });
      if (!res.data.error) {
        setSelectedUser(res.data);
      }
    } catch (error) {
      console.error('Failed to load user detail:', error);
      toast.error('Khong the tai chi tiet nguoi dung');
    }
  };

  const handleBlock = async (userId: string, block: boolean) => {
    try {
      setActionLoading(userId);
      const endpoint = block ? 'block' : 'unblock';
      await api.post(`/external/usage/${userId}/${endpoint}`, {}, {
        headers: { 'X-API-Key': 'nova-zalo-key-2024' }
      });
      toast.success(block ? 'Da chan nguoi dung' : 'Da mo chan nguoi dung');
      loadUsers();
      if (selectedUser?.user_id === userId) {
        loadUserDetail(userId);
      }
    } catch (error) {
      toast.error('Thao tac that bai');
    } finally {
      setActionLoading(null);
    }
  };

  const handleSetLimit = async () => {
    if (!selectedUser) return;
    try {
      setActionLoading('limit');
      await api.post(
        `/external/usage/${selectedUser.user_id}/set-limit?daily_limit=${limitForm.daily}&monthly_limit=${limitForm.monthly}`,
        {},
        { headers: { 'X-API-Key': 'nova-zalo-key-2024' } }
      );
      toast.success('Da cap nhat gioi han');
      setShowLimitModal(false);
      loadUserDetail(selectedUser.user_id);
    } catch (error) {
      toast.error('Khong the cap nhat gioi han');
    } finally {
      setActionLoading(null);
    }
  };

  const formatNumber = (num: number | undefined | null) => {
    const n = num ?? 0;
    if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
    if (n >= 1000) return (n / 1000).toFixed(1) + 'K';
    return n.toLocaleString();
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const filteredUsers = users.filter(u =>
    u.user_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (u.user_name && u.user_name.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <AdminLayout
      title="Token Usage"
      subtitle="Quan ly su dung token cua nguoi dung Zalo/External"
      actions={
        <button
          onClick={loadUsers}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Lam moi
        </button>
      }
    >
      {/* Summary Cards */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-5 mb-6">
          <div className="bg-white rounded-2xl p-5 border border-gray-100">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Tong nguoi dung</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{summary.total_users}</p>
              </div>
              <div className="w-12 h-12 bg-indigo-100 rounded-xl flex items-center justify-center">
                <Users className="w-6 h-6 text-indigo-600" />
              </div>
            </div>
          </div>
          <div className="bg-white rounded-2xl p-5 border border-gray-100">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Tong tokens</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{formatNumber(summary.total_tokens)}</p>
              </div>
              <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
                <Coins className="w-6 h-6 text-purple-600" />
              </div>
            </div>
          </div>
          <div className="bg-white rounded-2xl p-5 border border-gray-100">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Tong chi phi</p>
                <p className="text-3xl font-bold text-emerald-600 mt-2">${summary.total_cost_usd.toFixed(4)}</p>
              </div>
              <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-emerald-600" />
              </div>
            </div>
          </div>
          <div className="bg-white rounded-2xl p-5 border border-gray-100">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Tong requests</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{formatNumber(summary.total_requests)}</p>
              </div>
              <div className="w-12 h-12 bg-amber-100 rounded-xl flex items-center justify-center">
                <MessageSquare className="w-6 h-6 text-amber-600" />
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* User List */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100">
          <div className="p-4 border-b border-gray-100">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Tim kiem theo user_id hoac ten..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-gray-500">
              <Users className="w-12 h-12 mb-3 opacity-30" />
              <p>Chua co nguoi dung nao</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100 max-h-[600px] overflow-y-auto">
              {filteredUsers.map((user) => (
                <div
                  key={user.user_id}
                  onClick={() => loadUserDetail(user.user_id)}
                  className={`p-4 hover:bg-gray-50 cursor-pointer transition-colors ${
                    selectedUser?.user_id === user.user_id ? 'bg-indigo-50' : ''
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                        user.is_blocked ? 'bg-red-100' : 'bg-indigo-100'
                      }`}>
                        {user.is_blocked ? (
                          <ShieldOff className="w-5 h-5 text-red-600" />
                        ) : (
                          <Users className="w-5 h-5 text-indigo-600" />
                        )}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">
                          {user.user_name || user.user_id}
                        </p>
                        {user.user_name && (
                          <p className="text-xs text-gray-500">{user.user_id}</p>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-gray-900">{formatNumber(user.total_tokens)} tokens</p>
                      <p className="text-xs text-gray-500">${user.total_cost_usd.toFixed(4)}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between mt-3 text-xs text-gray-500">
                    <span>{user.total_requests} requests</span>
                    <span>Hom nay: {formatNumber(user.tokens_today)}</span>
                    <span>Hoat dong: {formatDate(user.last_active)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* User Detail */}
        <div className="bg-white rounded-2xl border border-gray-100">
          {selectedUser ? (
            <div className="h-full flex flex-col">
              {/* Header */}
              <div className="p-4 border-b border-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-gray-900">
                      {selectedUser.user_name || selectedUser.user_id}
                    </h3>
                    <p className="text-xs text-gray-500">{selectedUser.channel}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setLimitForm({
                          daily: selectedUser.period_usage.daily_limit,
                          monthly: selectedUser.period_usage.monthly_limit
                        });
                        setShowLimitModal(true);
                      }}
                      className="p-2 text-gray-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                      title="Cai dat gioi han"
                    >
                      <Settings className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => handleBlock(selectedUser.user_id, !selectedUser.status.is_blocked)}
                      disabled={actionLoading === selectedUser.user_id}
                      className={`p-2 rounded-lg transition-colors ${
                        selectedUser.status.is_blocked
                          ? 'text-emerald-600 hover:bg-emerald-50'
                          : 'text-red-600 hover:bg-red-50'
                      }`}
                      title={selectedUser.status.is_blocked ? 'Mo chan' : 'Chan nguoi dung'}
                    >
                      {selectedUser.status.is_blocked ? (
                        <Shield className="w-5 h-5" />
                      ) : (
                        <ShieldOff className="w-5 h-5" />
                      )}
                    </button>
                  </div>
                </div>

                {selectedUser.status.is_blocked && (
                  <div className="mt-3 p-2 bg-red-50 rounded-lg text-sm text-red-700 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4" />
                    <span>Da bi chan{selectedUser.status.blocked_reason ? `: ${selectedUser.status.blocked_reason}` : ''}</span>
                  </div>
                )}
              </div>

              {/* Stats */}
              <div className="p-4 border-b border-gray-100">
                <h4 className="text-sm font-medium text-gray-500 mb-3">Thong ke tong</h4>
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-gray-50 rounded-xl p-3">
                    <p className="text-xs text-gray-500">Total Tokens</p>
                    <p className="font-bold text-gray-900">{formatNumber(selectedUser.stats.total_tokens)}</p>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-3">
                    <p className="text-xs text-gray-500">Chi phi</p>
                    <p className="font-bold text-emerald-600">${selectedUser.stats.total_cost_usd.toFixed(4)}</p>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-3">
                    <p className="text-xs text-gray-500">Requests</p>
                    <p className="font-bold text-gray-900">{selectedUser.stats.total_requests}</p>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-3">
                    <p className="text-xs text-gray-500">Loi</p>
                    <p className={`font-bold ${selectedUser.stats.failed_requests > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                      {selectedUser.stats.failed_requests}
                    </p>
                  </div>
                </div>
              </div>

              {/* Period Usage */}
              <div className="p-4 border-b border-gray-100">
                <h4 className="text-sm font-medium text-gray-500 mb-3">Su dung ky hien tai</h4>
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-600">Hom nay</span>
                      <span className="font-medium">
                        {formatNumber(selectedUser.period_usage.tokens_today)}
                        {selectedUser.period_usage.daily_limit > 0 && (
                          <span className="text-gray-400">/{formatNumber(selectedUser.period_usage.daily_limit)}</span>
                        )}
                      </span>
                    </div>
                    {selectedUser.period_usage.daily_limit > 0 && (
                      <div className="w-full bg-gray-100 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full ${
                            selectedUser.period_usage.tokens_today >= selectedUser.period_usage.daily_limit
                              ? 'bg-red-500'
                              : 'bg-indigo-500'
                          }`}
                          style={{
                            width: `${Math.min((selectedUser.period_usage.tokens_today / selectedUser.period_usage.daily_limit) * 100, 100)}%`
                          }}
                        />
                      </div>
                    )}
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-600">Thang nay</span>
                      <span className="font-medium">
                        {formatNumber(selectedUser.period_usage.tokens_this_month)}
                        {selectedUser.period_usage.monthly_limit > 0 && (
                          <span className="text-gray-400">/{formatNumber(selectedUser.period_usage.monthly_limit)}</span>
                        )}
                      </span>
                    </div>
                    {selectedUser.period_usage.monthly_limit > 0 && (
                      <div className="w-full bg-gray-100 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full ${
                            selectedUser.period_usage.tokens_this_month >= selectedUser.period_usage.monthly_limit
                              ? 'bg-red-500'
                              : 'bg-indigo-500'
                          }`}
                          style={{
                            width: `${Math.min((selectedUser.period_usage.tokens_this_month / selectedUser.period_usage.monthly_limit) * 100, 100)}%`
                          }}
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Recent Requests */}
              <div className="flex-1 overflow-hidden flex flex-col">
                <div className="p-4 pb-2">
                  <h4 className="text-sm font-medium text-gray-500">Requests gan day</h4>
                </div>
                <div className="flex-1 overflow-y-auto px-4 pb-4">
                  <div className="space-y-2">
                    {selectedUser.recent_requests.map((req, idx) => (
                      <div
                        key={idx}
                        className="p-3 bg-gray-50 rounded-xl text-sm"
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className={`flex items-center gap-1 ${req.success ? 'text-emerald-600' : 'text-red-600'}`}>
                            {req.success ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                            {req.intent || 'unknown'}
                          </span>
                          <span className="text-gray-400">{formatTime(req.created_at)}</span>
                        </div>
                        <div className="flex items-center justify-between text-xs text-gray-500">
                          <span>{req.tokens} tokens</span>
                          <span>${req.cost_usd.toFixed(6)}</span>
                          <span>{req.response_time_ms}ms</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-gray-500 p-6">
              <Users className="w-16 h-16 mb-4 opacity-20" />
              <p className="text-center">Chon nguoi dung de xem chi tiet</p>
            </div>
          )}
        </div>
      </div>

      {/* Set Limit Modal */}
      {showLimitModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Cai dat gioi han token
            </h3>
            <p className="text-sm text-gray-500 mb-4">
              Dat gioi han 0 de khong gioi han
            </p>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Gioi han moi ngay
                </label>
                <input
                  type="number"
                  value={limitForm.daily}
                  onChange={(e) => setLimitForm({ ...limitForm, daily: parseInt(e.target.value) || 0 })}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="0 = khong gioi han"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Gioi han moi thang
                </label>
                <input
                  type="number"
                  value={limitForm.monthly}
                  onChange={(e) => setLimitForm({ ...limitForm, monthly: parseInt(e.target.value) || 0 })}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="0 = khong gioi han"
                />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowLimitModal(false)}
                className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Huy
              </button>
              <button
                onClick={handleSetLimit}
                disabled={actionLoading === 'limit'}
                className="flex-1 px-4 py-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-50"
              >
                {actionLoading === 'limit' ? 'Dang luu...' : 'Luu thay doi'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
