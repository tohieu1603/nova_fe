'use client';

import React, { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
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

interface AIUsageData {
  totals: {
    requests: number;
    tokens: number;
    cost_usd: number;
    avg_response_time_ms: number;
    errors: number;
    success_rate: number;
  };
  by_provider: Array<{
    provider: string;
    requests: number;
    tokens: number;
    cost_usd: number;
    avg_response_time_ms: number;
    errors: number;
  }>;
  by_operation: Array<{
    operation: string;
    requests: number;
    tokens: number;
    cost_usd: number;
  }>;
  daily_trend: Array<{
    date: string;
    requests: number;
    tokens: number;
    cost_usd: number;
  }>;
}

export default function AnalyticsDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [aiUsage, setAiUsage] = useState<AIUsageData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState(30);

  useEffect(() => {
    loadData();
  }, [selectedPeriod]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [statsRes, aiRes] = await Promise.all([
        api.get('/admin/dashboard/stats'),
        api.get(`/admin/analytics/ai-usage?days=${selectedPeriod}`),
      ]);
      setStats(statsRes.data.data);
      setAiUsage(aiRes.data.data);
    } catch (error) {
      console.error('Failed to load analytics:', error);
      toast.error('Không thể tải dữ liệu');
    } finally {
      setLoading(false);
    }
  };

  const fmt = (num: number | undefined | null) => (num ?? 0).toLocaleString();
  const fmtUsd = (num: number | undefined | null) => `$${(num ?? 0).toFixed(4)}`;

  return (
    <AdminLayout
      title="Analytics"
      subtitle="Thống kê AI và hiệu quả chatbot"
      actions={
        <div className="flex items-center gap-2">
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(Number(e.target.value))}
            className="px-3 py-1.5 border border-gray-300 rounded text-sm"
          >
            <option value={7}>7 ngày</option>
            <option value={30}>30 ngày</option>
            <option value={90}>90 ngày</option>
          </select>
          <button
            onClick={loadData}
            disabled={loading}
            className="p-1.5 text-gray-500 hover:text-gray-700 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      }
    >
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="w-8 h-8 border-2 border-gray-300 border-t-gray-600 rounded-full animate-spin" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Tổng quan hôm nay */}
          <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
              <h2 className="font-semibold text-gray-900">Tổng quan hôm nay</h2>
            </div>
            <table className="w-full text-sm">
              <tbody>
                <tr className="border-b border-gray-100">
                  <td className="px-4 py-2.5 text-gray-600">Hội thoại</td>
                  <td className="px-4 py-2.5 text-right font-mono">{stats?.conversations.today || 0}</td>
                  <td className="px-4 py-2.5 text-gray-500">
                    {(stats?.conversations.trend_percent || 0) >= 0 ? '+' : ''}{stats?.conversations.trend_percent || 0}% vs hôm qua
                  </td>
                </tr>
                <tr className="border-b border-gray-100">
                  <td className="px-4 py-2.5 text-gray-600">Tin nhắn</td>
                  <td className="px-4 py-2.5 text-right font-mono">{stats?.messages.today || 0}</td>
                  <td className="px-4 py-2.5 text-gray-500">TB {(stats?.messages.avg_per_conversation || 0).toFixed(1)} tin/hội thoại</td>
                </tr>
                <tr className="border-b border-gray-100">
                  <td className="px-4 py-2.5 text-gray-600">Khách active</td>
                  <td className="px-4 py-2.5 text-right font-mono">{stats?.customers.active_today || 0}</td>
                  <td className="px-4 py-2.5 text-gray-500">Tổng: {fmt(stats?.customers.total || 0)}</td>
                </tr>
                <tr className="border-b border-gray-100">
                  <td className="px-4 py-2.5 text-gray-600">AI Requests</td>
                  <td className="px-4 py-2.5 text-right font-mono">{fmt(stats?.ai_performance.requests_today || 0)}</td>
                  <td className="px-4 py-2.5 text-gray-500">{fmt(stats?.ai_performance.tokens_today || 0)} tokens</td>
                </tr>
                <tr className="border-b border-gray-100">
                  <td className="px-4 py-2.5 text-gray-600">Chi phí AI</td>
                  <td className="px-4 py-2.5 text-right font-mono">{fmtUsd(stats?.ai_performance.cost_today_usd || 0)}</td>
                  <td className="px-4 py-2.5 text-gray-500">Tháng: {fmtUsd(stats?.ai_performance.cost_month_usd || 0)}</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 text-gray-600">Response Time</td>
                  <td className="px-4 py-2.5 text-right font-mono">{stats?.ai_performance.avg_response_time_ms || 0}ms</td>
                  <td className="px-4 py-2.5 text-gray-500">Success: {stats?.ai_performance.success_rate || 100}%</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* AI Usage - Provider & Operation */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* By Provider */}
            <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
                <h2 className="font-semibold text-gray-900">Usage theo Provider ({selectedPeriod} ngày)</h2>
              </div>
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-4 py-2 text-left text-gray-600 font-medium">Provider</th>
                    <th className="px-4 py-2 text-right text-gray-600 font-medium">Requests</th>
                    <th className="px-4 py-2 text-right text-gray-600 font-medium">Tokens</th>
                    <th className="px-4 py-2 text-right text-gray-600 font-medium">Cost</th>
                    <th className="px-4 py-2 text-right text-gray-600 font-medium">Errors</th>
                  </tr>
                </thead>
                <tbody>
                  {aiUsage?.by_provider.map((p) => (
                    <tr key={p.provider} className="border-b border-gray-100 last:border-0">
                      <td className="px-4 py-2.5 font-medium capitalize">{p.provider}</td>
                      <td className="px-4 py-2.5 text-right font-mono">{fmt(p.requests)}</td>
                      <td className="px-4 py-2.5 text-right font-mono">{fmt(p.tokens)}</td>
                      <td className="px-4 py-2.5 text-right font-mono">{fmtUsd(p.cost_usd)}</td>
                      <td className="px-4 py-2.5 text-right font-mono">
                        <span className={p.errors > 0 ? 'text-red-600' : 'text-gray-400'}>{p.errors}</span>
                      </td>
                    </tr>
                  ))}
                  {(!aiUsage?.by_provider || aiUsage.by_provider.length === 0) && (
                    <tr><td colSpan={5} className="px-4 py-6 text-center text-gray-400">Chưa có dữ liệu</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* By Operation */}
            <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
                <h2 className="font-semibold text-gray-900">Usage theo Operation</h2>
              </div>
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-4 py-2 text-left text-gray-600 font-medium">Operation</th>
                    <th className="px-4 py-2 text-right text-gray-600 font-medium">Requests</th>
                    <th className="px-4 py-2 text-right text-gray-600 font-medium">Tokens</th>
                    <th className="px-4 py-2 text-right text-gray-600 font-medium">Cost</th>
                  </tr>
                </thead>
                <tbody>
                  {aiUsage?.by_operation.slice(0, 8).map((op) => (
                    <tr key={op.operation} className="border-b border-gray-100 last:border-0">
                      <td className="px-4 py-2.5 capitalize">{op.operation.replace(/_/g, ' ')}</td>
                      <td className="px-4 py-2.5 text-right font-mono">{fmt(op.requests)}</td>
                      <td className="px-4 py-2.5 text-right font-mono">{fmt(op.tokens)}</td>
                      <td className="px-4 py-2.5 text-right font-mono">{fmtUsd(op.cost_usd)}</td>
                    </tr>
                  ))}
                  {(!aiUsage?.by_operation || aiUsage.by_operation.length === 0) && (
                    <tr><td colSpan={4} className="px-4 py-6 text-center text-gray-400">Chưa có dữ liệu</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Intent & Sentiment */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Intent Distribution */}
            <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
                <h2 className="font-semibold text-gray-900">Phân loại Intent (7 ngày)</h2>
              </div>
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-4 py-2 text-left text-gray-600 font-medium">Intent</th>
                    <th className="px-4 py-2 text-right text-gray-600 font-medium">Số lượng</th>
                    <th className="px-4 py-2 text-right text-gray-600 font-medium">%</th>
                  </tr>
                </thead>
                <tbody>
                  {stats?.intent_distribution && Object.entries(stats.intent_distribution)
                    .sort(([,a], [,b]) => b - a)
                    .slice(0, 8)
                    .map(([intent, count]) => {
                      const total = Object.values(stats.intent_distribution).reduce((a, b) => a + b, 0);
                      return (
                        <tr key={intent} className="border-b border-gray-100 last:border-0">
                          <td className="px-4 py-2.5 capitalize">{intent.replace(/_/g, ' ')}</td>
                          <td className="px-4 py-2.5 text-right font-mono">{count}</td>
                          <td className="px-4 py-2.5 text-right text-gray-500">{((count / total) * 100).toFixed(1)}%</td>
                        </tr>
                      );
                    })}
                  {(!stats?.intent_distribution || Object.keys(stats.intent_distribution).length === 0) && (
                    <tr><td colSpan={3} className="px-4 py-6 text-center text-gray-400">Chưa có dữ liệu</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Sentiment Distribution */}
            <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
                <h2 className="font-semibold text-gray-900">Phân tích Sentiment (7 ngày)</h2>
              </div>
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-4 py-2 text-left text-gray-600 font-medium">Sentiment</th>
                    <th className="px-4 py-2 text-right text-gray-600 font-medium">Số lượng</th>
                    <th className="px-4 py-2 text-right text-gray-600 font-medium">%</th>
                  </tr>
                </thead>
                <tbody>
                  {stats?.sentiment_distribution && Object.entries(stats.sentiment_distribution)
                    .map(([sentiment, count]) => {
                      const total = Object.values(stats.sentiment_distribution).reduce((a, b) => a + b, 0);
                      return (
                        <tr key={sentiment} className="border-b border-gray-100 last:border-0">
                          <td className="px-4 py-2.5 capitalize">{sentiment}</td>
                          <td className="px-4 py-2.5 text-right font-mono">{count}</td>
                          <td className="px-4 py-2.5 text-right text-gray-500">{((count / total) * 100).toFixed(1)}%</td>
                        </tr>
                      );
                    })}
                  {(!stats?.sentiment_distribution || Object.keys(stats.sentiment_distribution).length === 0) && (
                    <tr><td colSpan={3} className="px-4 py-6 text-center text-gray-400">Chưa có dữ liệu</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Daily Trend */}
          <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
              <h2 className="font-semibold text-gray-900">Xu hướng sử dụng AI ({selectedPeriod} ngày gần nhất)</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-4 py-2 text-left text-gray-600 font-medium">Ngày</th>
                    <th className="px-4 py-2 text-right text-gray-600 font-medium">Requests</th>
                    <th className="px-4 py-2 text-right text-gray-600 font-medium">Tokens</th>
                    <th className="px-4 py-2 text-right text-gray-600 font-medium">Cost</th>
                  </tr>
                </thead>
                <tbody>
                  {aiUsage?.daily_trend.slice(-14).reverse().map((day) => (
                    <tr key={day.date} className="border-b border-gray-100 last:border-0">
                      <td className="px-4 py-2.5 font-mono text-gray-600">{day.date}</td>
                      <td className="px-4 py-2.5 text-right font-mono">{fmt(day.requests)}</td>
                      <td className="px-4 py-2.5 text-right font-mono">{fmt(day.tokens)}</td>
                      <td className="px-4 py-2.5 text-right font-mono">{fmtUsd(day.cost_usd)}</td>
                    </tr>
                  ))}
                  {(!aiUsage?.daily_trend || aiUsage.daily_trend.length === 0) && (
                    <tr><td colSpan={4} className="px-4 py-6 text-center text-gray-400">Chưa có dữ liệu</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Tổng kết */}
          <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
              <h2 className="font-semibold text-gray-900">Tổng kết {selectedPeriod} ngày</h2>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-gray-200">
              <div className="p-4 text-center">
                <div className="text-2xl font-mono font-bold text-gray-900">{fmt(aiUsage?.totals.requests || 0)}</div>
                <div className="text-sm text-gray-500 mt-1">Tổng requests</div>
              </div>
              <div className="p-4 text-center">
                <div className="text-2xl font-mono font-bold text-gray-900">{fmt(aiUsage?.totals.tokens || 0)}</div>
                <div className="text-sm text-gray-500 mt-1">Tổng tokens</div>
              </div>
              <div className="p-4 text-center">
                <div className="text-2xl font-mono font-bold text-gray-900">{fmtUsd(aiUsage?.totals.cost_usd || 0)}</div>
                <div className="text-sm text-gray-500 mt-1">Tổng chi phí</div>
              </div>
              <div className="p-4 text-center">
                <div className="text-2xl font-mono font-bold text-gray-900">{aiUsage?.totals.success_rate || 100}%</div>
                <div className="text-sm text-gray-500 mt-1">Tỷ lệ thành công</div>
              </div>
            </div>
            <div className="border-t border-gray-200 p-4">
              <table className="w-full text-sm">
                <tbody>
                  <tr>
                    <td className="py-1 text-gray-600">Chi phí TB/ngày</td>
                    <td className="py-1 text-right font-mono">{fmtUsd((aiUsage?.totals.cost_usd || 0) / selectedPeriod)}</td>
                    <td className="py-1 text-gray-600 pl-6">Tokens TB/ngày</td>
                    <td className="py-1 text-right font-mono">{fmt(Math.round((aiUsage?.totals.tokens || 0) / selectedPeriod))}</td>
                  </tr>
                  <tr>
                    <td className="py-1 text-gray-600">Dự báo/tháng</td>
                    <td className="py-1 text-right font-mono">{fmtUsd(((aiUsage?.totals.cost_usd || 0) / selectedPeriod) * 30)}</td>
                    <td className="py-1 text-gray-600 pl-6">Cost/1K tokens</td>
                    <td className="py-1 text-right font-mono">{fmtUsd(((aiUsage?.totals.cost_usd || 0) / Math.max(aiUsage?.totals.tokens || 1, 1)) * 1000)}</td>
                  </tr>
                  <tr>
                    <td className="py-1 text-gray-600">Response TB</td>
                    <td className="py-1 text-right font-mono">{aiUsage?.totals.avg_response_time_ms || 0}ms</td>
                    <td className="py-1 text-gray-600 pl-6">Tổng lỗi</td>
                    <td className="py-1 text-right font-mono">
                      <span className={(aiUsage?.totals.errors || 0) > 0 ? 'text-red-600' : ''}>{aiUsage?.totals.errors || 0}</span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
