'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { RefreshCw, Phone, ExternalLink, ChevronDown, ChevronUp } from 'lucide-react';
import { api } from '@/lib/api';
import toast from 'react-hot-toast';
import AdminLayout from '@/components/admin/AdminLayout';

interface FunnelStage {
  stage: string;
  stage_label: string;
  count: number;
  avg_conversion_prob: number;
  percent_of_total: number;
}

interface DropoffAnalysis {
  from_stage: string;
  to_stage: string;
  dropoff_percent: number;
  retained_percent: number;
}

interface HighRiskConversation {
  conversation_id: string;
  customer_name: string;
  customer_phone: string | null;
  funnel_stage: string;
  conversion_probability: number;
  drop_risk: string;
  suggested_action: string | null;
  products_interested: string[];
  objections: string[];
  updated_at: string | null;
}

interface PhoneInquiry {
  conversation_id: string;
  customer_name: string;
  customer_phone: string | null;
  funnel_stage: string;
  conversion_probability: number;
  products_interested: string[];
  objections: string[];
  buying_signals: string[];
  drop_risk: string;
  suggested_action: string | null;
  message_count: number;
  created_at: string | null;
  updated_at: string | null;
}

interface PhoneAnalytics {
  total_with_phone: number;
  total_without_phone: number;
  with_phone_converted: number;
  with_phone_inquiry_only: number;
  without_phone_converted: number;
  with_phone_conversion_rate: number;
  without_phone_conversion_rate: number;
  phone_inquiries: PhoneInquiry[];
  stages_distribution: Array<{ stage: string; count: number }>;
}

interface FunnelData {
  period_days: number;
  total_conversations: number;
  funnel_stages: FunnelStage[];
  dropoff_analysis: DropoffAnalysis[];
  conversion_metrics: {
    overall_conversion_rate: number;
    link_to_conversion_rate: number;
    intent_to_link_rate: number;
    avg_conversion_probability: number;
    max_conversion_probability: number;
    converted_count: number;
    link_sent_count: number;
  };
  risk_distribution: {
    low: number;
    medium: number;
    high: number;
    critical: number;
  };
  high_risk_conversations: HighRiskConversation[];
  top_buying_signals: Array<{ signal: string; count: number }>;
  top_objections: Array<{ objection: string; count: number }>;
  products_interested: Array<{ product: string; count: number }>;
  daily_trend: Array<Record<string, number | string>>;
  phone_analytics: PhoneAnalytics;
}

const STAGES: Record<string, string> = {
  started: 'Bắt đầu',
  engaged: 'Tương tác',
  interested: 'Quan tâm',
  intent_to_buy: 'Muốn mua',
  link_sent: 'Đã gửi link',
  converted: 'Chuyển đổi',
};

const RISK: Record<string, string> = {
  low: 'Thấp',
  medium: 'TB',
  high: 'Cao',
  critical: 'Nghiêm trọng',
};

export default function FunnelDashboard() {
  const [data, setData] = useState<FunnelData | null>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState(30);
  const [showAllRisk, setShowAllRisk] = useState(false);
  const [showAllPhone, setShowAllPhone] = useState(false);

  useEffect(() => {
    loadData();
  }, [period]);

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/admin/analytics/funnel?days=${period}`);
      setData(res.data.data);
    } catch {
      toast.error('Không thể tải dữ liệu');
    } finally {
      setLoading(false);
    }
  };

  const fmt = (n: number | undefined | null) => (n ?? 0).toLocaleString();
  const pct = (n: number, total: number) => total > 0 ? ((n / total) * 100).toFixed(1) : '0';
  const totalRisk = data ? Object.values(data.risk_distribution).reduce((a, b) => a + b, 0) : 0;

  const convRate = (idx: number) => {
    if (!data || idx === 0) return null;
    const prev = data.funnel_stages[idx - 1]?.count || 0;
    const curr = data.funnel_stages[idx]?.count || 0;
    return prev > 0 ? ((curr / prev) * 100).toFixed(1) : '0';
  };

  return (
    <AdminLayout
      title="Sales Funnel"
      subtitle="Phân tích hành trình khách hàng"
      actions={
        <div className="flex items-center gap-2">
          <select
            value={period}
            onChange={(e) => setPeriod(Number(e.target.value))}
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
      ) : data ? (
        <div className="space-y-6">
          {/* Tổng quan */}
          <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
              <h2 className="font-semibold text-gray-900">Tổng quan ({period} ngày)</h2>
            </div>
            <table className="w-full text-sm">
              <tbody>
                <tr className="border-b border-gray-100">
                  <td className="px-4 py-2.5 text-gray-600">Tổng hội thoại</td>
                  <td className="px-4 py-2.5 text-right font-mono font-medium">{fmt(data.total_conversations)}</td>
                  <td className="px-4 py-2.5 text-gray-500">Tất cả cuộc trò chuyện</td>
                </tr>
                <tr className="border-b border-gray-100">
                  <td className="px-4 py-2.5 text-gray-600">Tỷ lệ chuyển đổi</td>
                  <td className="px-4 py-2.5 text-right font-mono font-medium text-green-600">{data.conversion_metrics.overall_conversion_rate}%</td>
                  <td className="px-4 py-2.5 text-gray-500">{data.conversion_metrics.converted_count} đơn / {fmt(data.total_conversations)} hội thoại</td>
                </tr>
                <tr className="border-b border-gray-100">
                  <td className="px-4 py-2.5 text-gray-600">Đã gửi link</td>
                  <td className="px-4 py-2.5 text-right font-mono font-medium">{data.conversion_metrics.link_sent_count}</td>
                  <td className="px-4 py-2.5 text-gray-500">{data.conversion_metrics.link_to_conversion_rate}% đã mua</td>
                </tr>
                <tr className="border-b border-gray-100">
                  <td className="px-4 py-2.5 text-gray-600">Xác suất TB</td>
                  <td className="px-4 py-2.5 text-right font-mono font-medium">{data.conversion_metrics.avg_conversion_probability}%</td>
                  <td className="px-4 py-2.5 text-gray-500">Max: {data.conversion_metrics.max_conversion_probability}%</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 text-gray-600">Rủi ro cao/nghiêm trọng</td>
                  <td className="px-4 py-2.5 text-right font-mono font-medium text-red-600">{data.risk_distribution.high + data.risk_distribution.critical}</td>
                  <td className="px-4 py-2.5 text-gray-500">Cần xử lý ngay</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Thống kê SĐT */}
          {data.phone_analytics && (
            <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
                <h2 className="font-semibold text-gray-900">Thống kê theo SĐT</h2>
              </div>
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-4 py-2 text-left text-gray-600 font-medium">Chỉ số</th>
                    <th className="px-4 py-2 text-right text-gray-600 font-medium">Có SĐT</th>
                    <th className="px-4 py-2 text-right text-gray-600 font-medium">Không SĐT</th>
                    <th className="px-4 py-2 text-left text-gray-600 font-medium">Ghi chú</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-gray-100">
                    <td className="px-4 py-2.5">Tổng hội thoại</td>
                    <td className="px-4 py-2.5 text-right font-mono">{data.phone_analytics.total_with_phone}</td>
                    <td className="px-4 py-2.5 text-right font-mono text-gray-500">{data.phone_analytics.total_without_phone}</td>
                    <td className="px-4 py-2.5 text-gray-500">{pct(data.phone_analytics.total_with_phone, data.total_conversations)}% có SĐT</td>
                  </tr>
                  <tr className="border-b border-gray-100 bg-green-50">
                    <td className="px-4 py-2.5 font-medium">Đã mua</td>
                    <td className="px-4 py-2.5 text-right font-mono text-green-700 font-medium">{data.phone_analytics.with_phone_converted}</td>
                    <td className="px-4 py-2.5 text-right font-mono text-green-600">{data.phone_analytics.without_phone_converted}</td>
                    <td className="px-4 py-2.5 text-gray-600">Đã hoàn tất mua hàng</td>
                  </tr>
                  <tr className="border-b border-gray-100 bg-yellow-50">
                    <td className="px-4 py-2.5 font-medium">Chưa mua (có SĐT)</td>
                    <td className="px-4 py-2.5 text-right font-mono text-yellow-700 font-medium">{data.phone_analytics.with_phone_inquiry_only}</td>
                    <td className="px-4 py-2.5 text-right font-mono text-gray-400">-</td>
                    <td className="px-4 py-2.5 text-yellow-700">⚠️ Cần follow up</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5">Tỷ lệ chuyển đổi</td>
                    <td className="px-4 py-2.5 text-right font-mono">{data.phone_analytics.with_phone_conversion_rate}%</td>
                    <td className="px-4 py-2.5 text-right font-mono">{data.phone_analytics.without_phone_conversion_rate}%</td>
                    <td className="px-4 py-2.5 text-gray-500">
                      {data.phone_analytics.with_phone_conversion_rate > data.phone_analytics.without_phone_conversion_rate
                        ? 'Có SĐT tốt hơn' : 'Không SĐT cao hơn'}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {/* Khách có SĐT chưa mua */}
          {data.phone_analytics?.phone_inquiries.length > 0 && (
            <div className="bg-white border border-yellow-300 rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-yellow-200 bg-yellow-50 flex items-center justify-between">
                <div>
                  <h2 className="font-semibold text-yellow-800">⚠️ Khách có SĐT chưa mua ({data.phone_analytics.phone_inquiries.length})</h2>
                  <p className="text-sm text-yellow-700">Cần follow up</p>
                </div>
                {data.phone_analytics.phone_inquiries.length > 10 && (
                  <button onClick={() => setShowAllPhone(!showAllPhone)} className="text-sm text-yellow-700 flex items-center gap-1">
                    {showAllPhone ? 'Thu gọn' : 'Xem tất cả'}
                    {showAllPhone ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                )}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="px-3 py-2 text-left text-gray-600 font-medium">#</th>
                      <th className="px-3 py-2 text-left text-gray-600 font-medium">Khách</th>
                      <th className="px-3 py-2 text-left text-gray-600 font-medium">SĐT</th>
                      <th className="px-3 py-2 text-left text-gray-600 font-medium">Stage</th>
                      <th className="px-3 py-2 text-right text-gray-600 font-medium">Xác suất</th>
                      <th className="px-3 py-2 text-left text-gray-600 font-medium">Sản phẩm</th>
                      <th className="px-3 py-2 text-left text-gray-600 font-medium">Rủi ro</th>
                      <th className="px-3 py-2 text-center text-gray-600 font-medium">Xem</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(showAllPhone ? data.phone_analytics.phone_inquiries : data.phone_analytics.phone_inquiries.slice(0, 10)).map((p, i) => (
                      <tr key={p.conversation_id} className="border-b border-gray-100 hover:bg-yellow-50">
                        <td className="px-3 py-2 text-gray-400">{i + 1}</td>
                        <td className="px-3 py-2 font-medium">{p.customer_name}</td>
                        <td className="px-3 py-2">
                          {p.customer_phone ? (
                            <a href={`tel:${p.customer_phone}`} className="text-blue-600 hover:underline flex items-center gap-1">
                              <Phone className="w-3 h-3" />{p.customer_phone}
                            </a>
                          ) : '-'}
                        </td>
                        <td className="px-3 py-2">
                          <span className="px-2 py-0.5 bg-gray-100 rounded text-xs">{STAGES[p.funnel_stage] || p.funnel_stage}</span>
                        </td>
                        <td className="px-3 py-2 text-right font-mono">
                          <span className={p.conversion_probability >= 50 ? 'text-green-600' : p.conversion_probability >= 30 ? 'text-yellow-600' : 'text-gray-600'}>
                            {p.conversion_probability}%
                          </span>
                        </td>
                        <td className="px-3 py-2 text-xs text-gray-600 max-w-32 truncate">{p.products_interested.slice(0, 2).join(', ') || '-'}</td>
                        <td className="px-3 py-2">
                          <span className={`px-2 py-0.5 rounded text-xs ${
                            p.drop_risk === 'critical' ? 'bg-red-100 text-red-700' :
                            p.drop_risk === 'high' ? 'bg-orange-100 text-orange-700' :
                            p.drop_risk === 'medium' ? 'bg-yellow-100 text-yellow-700' : 'bg-gray-100 text-gray-600'
                          }`}>{RISK[p.drop_risk]}</span>
                        </td>
                        <td className="px-3 py-2 text-center">
                          <Link href={`/admin/conversations/${p.conversation_id}`} className="text-blue-600 hover:underline">
                            <ExternalLink className="w-4 h-4" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Funnel Stages */}
          <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
              <h2 className="font-semibold text-gray-900">Chi tiết Funnel</h2>
            </div>
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-2 text-left text-gray-600 font-medium">#</th>
                  <th className="px-4 py-2 text-left text-gray-600 font-medium">Giai đoạn</th>
                  <th className="px-4 py-2 text-right text-gray-600 font-medium">Số lượng</th>
                  <th className="px-4 py-2 text-right text-gray-600 font-medium">% Tổng</th>
                  <th className="px-4 py-2 text-right text-gray-600 font-medium">Conversion</th>
                  <th className="px-4 py-2 text-left text-gray-600 font-medium w-48">Biểu đồ</th>
                </tr>
              </thead>
              <tbody>
                {data.funnel_stages.map((s, i) => {
                  const max = data.funnel_stages[0]?.count || 1;
                  const w = Math.max((s.count / max) * 100, 3);
                  const rate = convRate(i);
                  return (
                    <tr key={s.stage} className="border-b border-gray-100">
                      <td className="px-4 py-2.5 text-gray-400">{i + 1}</td>
                      <td className="px-4 py-2.5 font-medium">{STAGES[s.stage] || s.stage_label}</td>
                      <td className="px-4 py-2.5 text-right font-mono">{fmt(s.count)}</td>
                      <td className="px-4 py-2.5 text-right text-gray-500">{s.percent_of_total}%</td>
                      <td className="px-4 py-2.5 text-right">
                        {rate !== null ? (
                          <span className={Number(rate) >= 50 ? 'text-green-600' : Number(rate) >= 25 ? 'text-yellow-600' : 'text-red-600'}>
                            {rate}%
                          </span>
                        ) : '-'}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="w-full bg-gray-100 rounded h-3">
                          <div className="bg-gray-600 h-3 rounded" style={{ width: `${w}%` }} />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Drop-off */}
          <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
              <h2 className="font-semibold text-gray-900">Phân tích Drop-off</h2>
            </div>
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-2 text-left text-gray-600 font-medium">Từ</th>
                  <th className="px-4 py-2 text-left text-gray-600 font-medium">Đến</th>
                  <th className="px-4 py-2 text-right text-gray-600 font-medium">Giữ lại</th>
                  <th className="px-4 py-2 text-right text-gray-600 font-medium">Rời bỏ</th>
                  <th className="px-4 py-2 text-left text-gray-600 font-medium w-40">Biểu đồ</th>
                </tr>
              </thead>
              <tbody>
                {data.dropoff_analysis.map((d, i) => (
                  <tr key={i} className="border-b border-gray-100">
                    <td className="px-4 py-2.5">{STAGES[d.from_stage] || d.from_stage}</td>
                    <td className="px-4 py-2.5">{STAGES[d.to_stage] || d.to_stage}</td>
                    <td className="px-4 py-2.5 text-right font-mono text-green-600">{d.retained_percent}%</td>
                    <td className="px-4 py-2.5 text-right font-mono text-red-600">{d.dropoff_percent}%</td>
                    <td className="px-4 py-2.5">
                      <div className="w-full bg-gray-100 rounded h-2 flex overflow-hidden">
                        <div className="bg-green-500 h-2" style={{ width: `${d.retained_percent}%` }} />
                        <div className="bg-red-400 h-2" style={{ width: `${d.dropoff_percent}%` }} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Risk Distribution */}
          <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
              <h2 className="font-semibold text-gray-900">Phân bố rủi ro (Tổng: {totalRisk})</h2>
            </div>
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-2 text-left text-gray-600 font-medium">Mức độ</th>
                  <th className="px-4 py-2 text-right text-gray-600 font-medium">Số lượng</th>
                  <th className="px-4 py-2 text-right text-gray-600 font-medium">%</th>
                  <th className="px-4 py-2 text-left text-gray-600 font-medium">Mô tả</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-gray-100">
                  <td className="px-4 py-2.5"><span className="px-2 py-0.5 bg-green-100 text-green-700 rounded text-xs">Thấp</span></td>
                  <td className="px-4 py-2.5 text-right font-mono">{data.risk_distribution.low}</td>
                  <td className="px-4 py-2.5 text-right text-gray-500">{pct(data.risk_distribution.low, totalRisk)}%</td>
                  <td className="px-4 py-2.5 text-gray-500">Không cần can thiệp</td>
                </tr>
                <tr className="border-b border-gray-100">
                  <td className="px-4 py-2.5"><span className="px-2 py-0.5 bg-yellow-100 text-yellow-700 rounded text-xs">Trung bình</span></td>
                  <td className="px-4 py-2.5 text-right font-mono">{data.risk_distribution.medium}</td>
                  <td className="px-4 py-2.5 text-right text-gray-500">{pct(data.risk_distribution.medium, totalRisk)}%</td>
                  <td className="px-4 py-2.5 text-gray-500">Theo dõi thêm</td>
                </tr>
                <tr className="border-b border-gray-100">
                  <td className="px-4 py-2.5"><span className="px-2 py-0.5 bg-orange-100 text-orange-700 rounded text-xs">Cao</span></td>
                  <td className="px-4 py-2.5 text-right font-mono">{data.risk_distribution.high}</td>
                  <td className="px-4 py-2.5 text-right text-gray-500">{pct(data.risk_distribution.high, totalRisk)}%</td>
                  <td className="px-4 py-2.5 text-gray-500">Cần liên hệ sớm</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5"><span className="px-2 py-0.5 bg-red-100 text-red-700 rounded text-xs">Nghiêm trọng</span></td>
                  <td className="px-4 py-2.5 text-right font-mono">{data.risk_distribution.critical}</td>
                  <td className="px-4 py-2.5 text-right text-gray-500">{pct(data.risk_distribution.critical, totalRisk)}%</td>
                  <td className="px-4 py-2.5 text-gray-500">Xử lý ngay lập tức</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* High-Risk Conversations */}
          {data.high_risk_conversations.length > 0 && (
            <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-200 bg-gray-50 flex items-center justify-between">
                <h2 className="font-semibold text-gray-900">Cần xử lý ({data.high_risk_conversations.length})</h2>
                {data.high_risk_conversations.length > 5 && (
                  <button onClick={() => setShowAllRisk(!showAllRisk)} className="text-sm text-gray-600 flex items-center gap-1">
                    {showAllRisk ? 'Thu gọn' : 'Xem tất cả'}
                    {showAllRisk ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                )}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="px-3 py-2 text-left text-gray-600 font-medium">#</th>
                      <th className="px-3 py-2 text-left text-gray-600 font-medium">Khách</th>
                      <th className="px-3 py-2 text-left text-gray-600 font-medium">SĐT</th>
                      <th className="px-3 py-2 text-left text-gray-600 font-medium">Stage</th>
                      <th className="px-3 py-2 text-right text-gray-600 font-medium">Xác suất</th>
                      <th className="px-3 py-2 text-left text-gray-600 font-medium">Rủi ro</th>
                      <th className="px-3 py-2 text-left text-gray-600 font-medium">Đề xuất</th>
                      <th className="px-3 py-2 text-center text-gray-600 font-medium">Xem</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(showAllRisk ? data.high_risk_conversations : data.high_risk_conversations.slice(0, 5)).map((c, i) => (
                      <tr key={c.conversation_id} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="px-3 py-2 text-gray-400">{i + 1}</td>
                        <td className="px-3 py-2 font-medium">{c.customer_name}</td>
                        <td className="px-3 py-2 text-gray-500">{c.customer_phone || '-'}</td>
                        <td className="px-3 py-2">
                          <span className="px-2 py-0.5 bg-gray-100 rounded text-xs">{STAGES[c.funnel_stage] || c.funnel_stage}</span>
                        </td>
                        <td className="px-3 py-2 text-right font-mono">{c.conversion_probability}%</td>
                        <td className="px-3 py-2">
                          <span className={`px-2 py-0.5 rounded text-xs ${
                            c.drop_risk === 'critical' ? 'bg-red-100 text-red-700' :
                            c.drop_risk === 'high' ? 'bg-orange-100 text-orange-700' : 'bg-yellow-100 text-yellow-700'
                          }`}>{RISK[c.drop_risk]}</span>
                        </td>
                        <td className="px-3 py-2 text-gray-600 text-xs max-w-40 truncate">{c.suggested_action || '-'}</td>
                        <td className="px-3 py-2 text-center">
                          <Link href={`/admin/conversations/${c.conversation_id}`} className="text-blue-600 hover:underline">
                            <ExternalLink className="w-4 h-4" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Signals, Objections, Products */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Buying Signals */}
            <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
                <h2 className="font-semibold text-gray-900">Tín hiệu mua ({data.top_buying_signals.length})</h2>
              </div>
              <table className="w-full text-sm">
                <tbody>
                  {data.top_buying_signals.slice(0, 8).map((s, i) => (
                    <tr key={i} className="border-b border-gray-100 last:border-0">
                      <td className="px-4 py-2 text-gray-400 w-8">{i + 1}</td>
                      <td className="px-4 py-2">{s.signal}</td>
                      <td className="px-4 py-2 text-right font-mono text-green-600">{s.count}</td>
                    </tr>
                  ))}
                  {data.top_buying_signals.length === 0 && (
                    <tr><td colSpan={3} className="px-4 py-6 text-center text-gray-400">Chưa có</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Objections */}
            <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
                <h2 className="font-semibold text-gray-900">Lý do từ chối ({data.top_objections.length})</h2>
              </div>
              <table className="w-full text-sm">
                <tbody>
                  {data.top_objections.slice(0, 8).map((o, i) => (
                    <tr key={i} className="border-b border-gray-100 last:border-0">
                      <td className="px-4 py-2 text-gray-400 w-8">{i + 1}</td>
                      <td className="px-4 py-2">{o.objection}</td>
                      <td className="px-4 py-2 text-right font-mono text-red-600">{o.count}</td>
                    </tr>
                  ))}
                  {data.top_objections.length === 0 && (
                    <tr><td colSpan={3} className="px-4 py-6 text-center text-gray-400">Chưa có</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Products */}
            <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
                <h2 className="font-semibold text-gray-900">Sản phẩm quan tâm ({data.products_interested.length})</h2>
              </div>
              <table className="w-full text-sm">
                <tbody>
                  {data.products_interested.slice(0, 8).map((p, i) => (
                    <tr key={i} className="border-b border-gray-100 last:border-0">
                      <td className="px-4 py-2 text-gray-400 w-8">{i + 1}</td>
                      <td className="px-4 py-2 truncate max-w-32">{p.product}</td>
                      <td className="px-4 py-2 text-right font-mono text-gray-700">{p.count}</td>
                    </tr>
                  ))}
                  {data.products_interested.length === 0 && (
                    <tr><td colSpan={3} className="px-4 py-6 text-center text-gray-400">Chưa có</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-center h-64 text-gray-500">Không có dữ liệu</div>
      )}
    </AdminLayout>
  );
}
