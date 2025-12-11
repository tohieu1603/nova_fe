'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { customersApi, CustomerDetail, CustomerChannel } from '@/lib/api';
import AdminLayout from '@/components/admin/AdminLayout';
import toast from 'react-hot-toast';

export default function UserDetailPage() {
  const params = useParams();
  const customerId = params.id as string;  // Keep as string for UUID/ObjectId support

  const [customer, setCustomer] = useState<CustomerDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Token limit form
  const [newLimit, setNewLimit] = useState<string>('');
  const [limitLoading, setLimitLoading] = useState(false);

  // Block form
  const [blockReason, setBlockReason] = useState('');
  const [blockLoading, setBlockLoading] = useState(false);

  const loadCustomer = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await customersApi.get(customerId);
      setCustomer(data);
      setNewLimit(data.token_limit > 0 ? data.token_limit.toString() : '');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Load that bai');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (customerId) {
      loadCustomer();
    }
  }, [customerId]);

  const handleSetTokenLimit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLimitLoading(true);
    try {
      const limit = newLimit ? parseInt(newLimit) : 0;
      await customersApi.setTokenLimit(customerId, limit);
      loadCustomer();
      toast.success('Cap nhat thanh cong');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Cap nhat that bai');
    } finally {
      setLimitLoading(false);
    }
  };

  const handleBlock = async () => {
    if (!confirm('Block user nay?')) return;
    setBlockLoading(true);
    try {
      await customersApi.block(customerId, blockReason || undefined);
      loadCustomer();
      setBlockReason('');
      toast.success('Da block');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Block that bai');
    } finally {
      setBlockLoading(false);
    }
  };

  const handleUnblock = async () => {
    if (!confirm('Unblock user nay?')) return;
    setBlockLoading(true);
    try {
      await customersApi.unblock(customerId);
      loadCustomer();
      toast.success('Da unblock');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Unblock that bai');
    } finally {
      setBlockLoading(false);
    }
  };

  const handleDeactivateChannel = async (channel: CustomerChannel) => {
    if (!confirm(`Deactivate ${channel.type}:${channel.user_id}?`)) return;
    try {
      await customersApi.deactivateChannel(channel.type, channel.user_id);
      loadCustomer();
      toast.success('Da deactivate channel');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Deactivate that bai');
    }
  };

  const formatNumber = (n: number | undefined | null) => (n ?? 0).toLocaleString('vi-VN');
  const formatDate = (d: string | null) => d ? new Date(d).toLocaleString('vi-VN') : '-';

  if (loading) {
    return (
      <AdminLayout title="Customer Detail" subtitle="Dang tai...">
        <div className="flex items-center justify-center h-64">
          <p className="text-gray-500">Dang tai...</p>
        </div>
      </AdminLayout>
    );
  }

  if (error || !customer) {
    return (
      <AdminLayout title="Customer Detail" subtitle="Loi">
        <div className="bg-white border border-gray-200 p-8 text-center">
          <p className="text-red-600 mb-4">{error || 'Khong tim thay'}</p>
          <Link href="/admin/users" className="text-blue-600 hover:underline text-sm">
            Quay lai danh sach
          </Link>
        </div>
      </AdminLayout>
    );
  }

  const usagePercent = customer.token_limit > 0
    ? (customer.tokens_this_month / customer.token_limit) * 100
    : 0;

  return (
    <AdminLayout
      title={customer.full_name || 'Customer'}
      subtitle={`ID: ${customer.id} • ${customer.phone || 'Chua co SĐT'}`}
      actions={
        <Link href="/admin/users" className="px-3 py-1.5 border border-gray-200 text-sm hover:bg-gray-50">
          Quay lai
        </Link>
      }
    >
      {/* Status Banner */}
      {customer.is_blocked && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2 mb-4 text-sm">
          <strong>Blocked:</strong> {customer.blocked_reason || 'Khong co ly do'}
        </div>
      )}

      {/* Overview */}
      <div className="grid grid-cols-4 gap-4 mb-4">
        <div className="bg-white border border-gray-200 p-3">
          <p className="text-xs text-gray-500">Tier</p>
          <p className="text-lg font-mono capitalize">{customer.tier}</p>
        </div>
        <div className="bg-white border border-gray-200 p-3">
          <p className="text-xs text-gray-500">Total Requests</p>
          <p className="text-lg font-mono">{formatNumber(customer.total_requests)}</p>
        </div>
        <div className="bg-white border border-gray-200 p-3">
          <p className="text-xs text-gray-500">Total Tokens</p>
          <p className="text-lg font-mono">{formatNumber(customer.total_tokens_used)}</p>
        </div>
        <div className="bg-white border border-gray-200 p-3">
          <p className="text-xs text-gray-500">Est. Cost</p>
          <p className="text-lg font-mono">${customer.total_cost.toFixed(4)}</p>
        </div>
      </div>

      {/* Token Usage */}
      <div className="bg-white border border-gray-200 p-4 mb-4">
        <h2 className="font-medium mb-3">Token Usage thang nay</h2>
        <div className="flex items-baseline gap-2 mb-2">
          <span className="text-2xl font-mono">{formatNumber(customer.tokens_this_month)}</span>
          <span className="text-gray-500">/ {formatNumber(customer.token_limit || 200000)}</span>
        </div>
        <div className="w-full bg-gray-200 h-2 mb-2">
          <div
            className={`h-2 ${
              usagePercent > 90 ? 'bg-red-500' :
              usagePercent > 70 ? 'bg-yellow-500' : 'bg-green-500'
            }`}
            style={{ width: `${Math.min(100, usagePercent)}%` }}
          />
        </div>
        <p className="text-xs text-gray-500">
          Con lai: <span className="text-green-700 font-mono">{formatNumber(customer.tokens_remaining)}</span>
        </p>

        {/* Set Token Limit */}
        <div className="mt-4 pt-4 border-t border-gray-100">
          <form onSubmit={handleSetTokenLimit} className="flex gap-2 items-end">
            <div className="flex-1 max-w-xs">
              <label className="text-xs text-gray-600 mb-1 block">Token limit moi</label>
              <input
                type="number"
                placeholder="200000 (mac dinh)"
                value={newLimit}
                onChange={(e) => setNewLimit(e.target.value)}
                className="w-full px-3 py-1.5 border border-gray-200 text-sm focus:outline-none focus:border-gray-400"
              />
            </div>
            <button
              type="submit"
              disabled={limitLoading}
              className="px-3 py-1.5 bg-gray-800 text-white text-sm hover:bg-gray-700 disabled:opacity-50"
            >
              {limitLoading ? 'Luu...' : 'Luu'}
            </button>
          </form>
        </div>
      </div>

      {/* Linked Channels */}
      <div className="bg-white border border-gray-200 p-4 mb-4">
        <h2 className="font-medium mb-3">Linked Channels ({customer.channels.length})</h2>

        {customer.channels.length === 0 ? (
          <p className="text-gray-500 text-sm">Chua link channel nao</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-3 py-2 text-left font-medium text-gray-600">Channel</th>
                <th className="px-3 py-2 text-left font-medium text-gray-600">User ID</th>
                <th className="px-3 py-2 text-left font-medium text-gray-600">Ten</th>
                <th className="px-3 py-2 text-left font-medium text-gray-600">Linked</th>
                <th className="px-3 py-2 text-left font-medium text-gray-600">Last used</th>
                <th className="px-3 py-2 text-right font-medium text-gray-600">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {customer.channels.map((channel, idx) => (
                <tr key={idx} className="hover:bg-gray-50">
                  <td className="px-3 py-2">
                    <span className={`${
                      channel.type === 'zalo' ? 'text-blue-700' :
                      channel.type === 'messenger' ? 'text-purple-700' :
                      'text-gray-700'
                    }`}>
                      {channel.type.toUpperCase()}
                    </span>
                    {channel.is_primary && (
                      <span className="ml-1 text-xs text-green-600">(Primary)</span>
                    )}
                  </td>
                  <td className="px-3 py-2 font-mono text-xs">{channel.user_id}</td>
                  <td className="px-3 py-2">{channel.user_name || '-'}</td>
                  <td className="px-3 py-2 text-xs text-gray-500">{formatDate(channel.linked_at)}</td>
                  <td className="px-3 py-2 text-xs text-gray-500">{formatDate(channel.last_used_at)}</td>
                  <td className="px-3 py-2 text-right">
                    <button
                      onClick={() => handleDeactivateChannel(channel)}
                      className="px-2 py-1 text-xs text-red-600 hover:bg-red-50 border border-red-200"
                    >
                      Deactivate
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Block/Unblock */}
      <div className="bg-white border border-gray-200 p-4 mb-4">
        <h2 className="font-medium mb-3">Trang thai</h2>

        {customer.is_blocked ? (
          <div>
            <p className="text-sm text-gray-600 mb-3">
              User dang bi <span className="text-red-600 font-medium">blocked</span>.
              {customer.blocked_reason && <span> Ly do: {customer.blocked_reason}</span>}
            </p>
            <button
              onClick={handleUnblock}
              disabled={blockLoading}
              className="px-3 py-1.5 bg-green-700 text-white text-sm hover:bg-green-600 disabled:opacity-50"
            >
              {blockLoading ? 'Dang xu ly...' : 'Unblock'}
            </button>
          </div>
        ) : (
          <div>
            <p className="text-sm text-gray-600 mb-3">
              User dang <span className="text-green-700 font-medium">active</span>.
            </p>
            <div className="flex gap-2 items-end">
              <div className="flex-1 max-w-md">
                <label className="text-xs text-gray-600 mb-1 block">Ly do block (tuy chon)</label>
                <input
                  type="text"
                  placeholder="Nhap ly do..."
                  value={blockReason}
                  onChange={(e) => setBlockReason(e.target.value)}
                  className="w-full px-3 py-1.5 border border-gray-200 text-sm focus:outline-none focus:border-gray-400"
                />
              </div>
              <button
                onClick={handleBlock}
                disabled={blockLoading}
                className="px-3 py-1.5 bg-red-600 text-white text-sm hover:bg-red-700 disabled:opacity-50"
              >
                {blockLoading ? 'Dang xu ly...' : 'Block'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Meta */}
      <div className="bg-white border border-gray-200 p-4">
        <h2 className="font-medium mb-3">Thong tin</h2>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-gray-500">Created:</span>
            <span className="ml-2 font-mono">{formatDate(customer.created_at)}</span>
          </div>
          <div>
            <span className="text-gray-500">Customer ID:</span>
            <span className="ml-2 font-mono">{customer.id}</span>
          </div>
          {customer.username && (
            <div>
              <span className="text-gray-500">Username:</span>
              <span className="ml-2 font-mono text-purple-700">@{customer.username}</span>
            </div>
          )}
          {customer.zalo_id && (
            <div>
              <span className="text-gray-500">Zalo ID:</span>
              <span className="ml-2 font-mono">{customer.zalo_id}</span>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
