'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { customersApi, CustomerListItem, CustomerStats } from '@/lib/api';
import AdminLayout from '@/components/admin/AdminLayout';
import toast from 'react-hot-toast';

export default function UsersPage() {
  const [customers, setCustomers] = useState<CustomerListItem[]>([]);
  const [stats, setStats] = useState<CustomerStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [blockedOnly, setBlockedOnly] = useState(false);
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const limit = 20;

  // Link channel modal
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [linkForm, setLinkForm] = useState({
    phone: '',
    channel_type: 'zalo',
    channel_user_id: '',
    channel_user_name: '',
  });
  const [linkLoading, setLinkLoading] = useState(false);

  // Create customer modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState({
    username: '',
    password: '',
    full_name: '',
    phone: '',
    token_limit: 200000,
  });
  const [createLoading, setCreateLoading] = useState(false);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await customersApi.list({
        limit,
        offset: page * limit,
        search: search || undefined,
        blocked_only: blockedOnly || undefined,
      });
      setCustomers(data.customers);
      setTotal(data.total);
    } catch (error) {
      console.error('Failed to load customers:', error);
      toast.error('Load that bai');
    } finally {
      setLoading(false);
    }
  }, [page, search, blockedOnly]);

  const loadStats = async () => {
    try {
      const data = await customersApi.getStats();
      setStats(data);
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  };

  useEffect(() => {
    loadCustomers();
    loadStats();
  }, [loadCustomers]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(0);
    loadCustomers();
  };

  const handleBlock = async (customerId: number) => {
    const reason = prompt('Ly do block (de trong neu khong co):');
    if (reason === null) return;

    try {
      await customersApi.block(customerId, reason || undefined);
      loadCustomers();
      loadStats();
      toast.success('Da block');
    } catch {
      toast.error('Block that bai');
    }
  };

  const handleUnblock = async (customerId: number) => {
    if (!confirm('Unblock user nay?')) return;

    try {
      await customersApi.unblock(customerId);
      loadCustomers();
      loadStats();
      toast.success('Da unblock');
    } catch {
      toast.error('Unblock that bai');
    }
  };

  const handleLinkChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    setLinkLoading(true);

    try {
      const result = await customersApi.linkChannel(linkForm);
      if (result.success) {
        toast.success('Link thanh cong');
        loadCustomers();
        loadStats();
        setLinkForm({ phone: '', channel_type: 'zalo', channel_user_id: '', channel_user_name: '' });
        setShowLinkModal(false);
      } else {
        toast.error(result.message || 'Link that bai');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Link that bai');
    } finally {
      setLinkLoading(false);
    }
  };

  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateLoading(true);

    try {
      const result = await customersApi.create({
        username: createForm.username,
        password: createForm.password,
        full_name: createForm.full_name || undefined,
        phone: createForm.phone || undefined,
        token_limit: createForm.token_limit || 0,
      });
      if (result.success) {
        toast.success(`Tao thanh cong: ${result.username}`);
        loadCustomers();
        loadStats();
        setCreateForm({ username: '', password: '', full_name: '', phone: '', token_limit: 200000 });
        setShowCreateModal(false);
      } else {
        toast.error(result.error || 'Tao that bai');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Tao that bai');
    } finally {
      setCreateLoading(false);
    }
  };

  const handleResetZalo = async (customerId: number, username: string) => {
    if (!confirm(`Reset Zalo link cho "${username}"? Customer phai scan QR lai.`)) return;

    try {
      const result = await customersApi.resetZalo(customerId);
      if (result.success) {
        toast.success(result.message);
        loadCustomers();
      } else {
        toast.error(result.error || 'Reset that bai');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Reset that bai');
    }
  };

  const formatNumber = (n: number | undefined | null) => (n ?? 0).toLocaleString('vi-VN');
  const formatDate = (d: string | null) => d ? new Date(d).toLocaleDateString('vi-VN') : '-';

  const totalPages = Math.ceil(total / limit);

  return (
    <AdminLayout
      title="Customers"
      subtitle={`${total} khach hang`}
      actions={
        <div className="flex gap-2">
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-3 py-1.5 bg-gray-800 text-white text-sm hover:bg-gray-700"
          >
            + Tao Account
          </button>
          <button
            onClick={() => setShowLinkModal(true)}
            className="px-3 py-1.5 bg-green-700 text-white text-sm hover:bg-green-600"
          >
            + Link Zalo
          </button>
        </div>
      }
    >
      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-4 gap-4 mb-4">
          <div className="bg-white border border-gray-200 p-3">
            <p className="text-xs text-gray-500">Tong</p>
            <p className="text-xl font-mono">{formatNumber(stats.total_customers)}</p>
          </div>
          <div className="bg-white border border-gray-200 p-3">
            <p className="text-xs text-gray-500">Active / Blocked</p>
            <p className="text-xl font-mono">
              <span className="text-green-700">{formatNumber(stats.active_customers)}</span>
              <span className="text-gray-400 mx-1">/</span>
              <span className="text-red-600">{formatNumber(stats.blocked_customers)}</span>
            </p>
          </div>
          <div className="bg-white border border-gray-200 p-3">
            <p className="text-xs text-gray-500">Linked Channels</p>
            <p className="text-xl font-mono text-blue-700">{formatNumber(stats.total_linked_channels)}</p>
          </div>
          <div className="bg-white border border-gray-200 p-3">
            <p className="text-xs text-gray-500">Total Tokens</p>
            <p className="text-xl font-mono">{formatNumber(stats.total_tokens_used)}</p>
          </div>
        </div>
      )}

      {/* Search & Filter */}
      <div className="bg-white border border-gray-200 p-3 mb-4 flex items-center justify-between">
        <form onSubmit={handleSearch} className="flex gap-2">
          <input
            type="text"
            placeholder="Tim theo ten, phone, Zalo ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="px-3 py-1.5 border border-gray-200 w-64 text-sm focus:outline-none focus:border-gray-400"
          />
          <button type="submit" className="px-3 py-1.5 bg-gray-800 text-white text-sm">
            Tim
          </button>
        </form>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={blockedOnly}
            onChange={(e) => {
              setBlockedOnly(e.target.checked);
              setPage(0);
            }}
          />
          Chi blocked
        </label>
      </div>

      {/* Table */}
      <div className="bg-white border border-gray-200">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-gray-600">User</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Account</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Zalo</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Token Usage</th>
              <th className="px-4 py-3 text-center font-medium text-gray-600">Status</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                  Dang tai...
                </td>
              </tr>
            ) : customers.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                  Khong tim thay
                </td>
              </tr>
            ) : (
              customers.map((c) => (
                <tr key={c.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <p className="font-medium">{c.full_name || 'Chua co ten'}</p>
                    <p className="text-xs text-gray-500">{c.phone || '-'}</p>
                    <p className="text-xs text-gray-400">{formatDate(c.created_at)}</p>
                  </td>
                  <td className="px-4 py-3">
                    {c.username ? (
                      <span className="font-mono text-purple-700">@{c.username}</span>
                    ) : (
                      <span className="text-gray-400">-</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {c.zalo_id ? (
                      <div>
                        <p className="text-green-700">{c.zalo_name || 'Linked'}</p>
                        <p className="text-xs text-gray-400 font-mono">{c.zalo_id.slice(0, 12)}...</p>
                      </div>
                    ) : (
                      <span className="text-gray-400">-</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-mono">
                      {formatNumber(c.tokens_this_month)} / {formatNumber(c.token_limit || 200000)}
                    </p>
                    <div className="w-24 bg-gray-200 h-1.5 mt-1">
                      <div
                        className={`h-1.5 ${
                          c.tokens_this_month / (c.token_limit || 200000) > 0.9
                            ? 'bg-red-500'
                            : c.tokens_this_month / (c.token_limit || 200000) > 0.7
                            ? 'bg-yellow-500'
                            : 'bg-green-500'
                        }`}
                        style={{
                          width: `${Math.min(100, (c.tokens_this_month / (c.token_limit || 200000)) * 100)}%`,
                        }}
                      />
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5">Total: {formatNumber(c.total_tokens_used)}</p>
                  </td>
                  <td className="px-4 py-3 text-center">
                    {c.is_blocked ? (
                      <span className="text-red-600">Blocked</span>
                    ) : (
                      <span className="text-green-700">Active</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Link
                        href={`/admin/users/${c.id}`}
                        className="px-2 py-1 text-xs text-blue-600 hover:bg-blue-50 border border-blue-200"
                      >
                        Chi tiet
                      </Link>
                      {c.zalo_id && (
                        <button
                          onClick={() => handleResetZalo(c.id, c.username || c.full_name || 'user')}
                          className="px-2 py-1 text-xs text-orange-600 hover:bg-orange-50 border border-orange-200"
                        >
                          Reset Zalo
                        </button>
                      )}
                      {c.is_blocked ? (
                        <button
                          onClick={() => handleUnblock(c.id)}
                          className="px-2 py-1 text-xs text-green-600 hover:bg-green-50 border border-green-200"
                        >
                          Unblock
                        </button>
                      ) : (
                        <button
                          onClick={() => handleBlock(c.id)}
                          className="px-2 py-1 text-xs text-red-600 hover:bg-red-50 border border-red-200"
                        >
                          Block
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-between">
            <p className="text-xs text-gray-500">
              {page * limit + 1} - {Math.min((page + 1) * limit, total)} / {total}
            </p>
            <div className="flex gap-1">
              <button
                onClick={() => setPage(Math.max(0, page - 1))}
                disabled={page === 0}
                className="px-2 py-1 text-xs border border-gray-200 disabled:opacity-50"
              >
                Truoc
              </button>
              <button
                onClick={() => setPage(Math.min(totalPages - 1, page + 1))}
                disabled={page >= totalPages - 1}
                className="px-2 py-1 text-xs border border-gray-200 disabled:opacity-50"
              >
                Sau
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Link Channel Modal */}
      {showLinkModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white w-full max-w-md m-4">
            <div className="px-4 py-3 border-b border-gray-200 flex justify-between items-center">
              <h2 className="font-medium">Link Zalo Account</h2>
              <button onClick={() => setShowLinkModal(false)} className="text-gray-400 hover:text-gray-600">
                X
              </button>
            </div>

            <form onSubmit={handleLinkChannel} className="p-4 space-y-4">
              <div>
                <label className="block text-sm text-gray-600 mb-1">Phone *</label>
                <input
                  type="text"
                  required
                  placeholder="0901234567"
                  value={linkForm.phone}
                  onChange={(e) => setLinkForm({ ...linkForm, phone: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 text-sm focus:outline-none focus:border-gray-400"
                />
              </div>

              <div>
                <label className="block text-sm text-gray-600 mb-1">Channel</label>
                <select
                  value={linkForm.channel_type}
                  onChange={(e) => setLinkForm({ ...linkForm, channel_type: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 text-sm focus:outline-none focus:border-gray-400"
                >
                  <option value="zalo">Zalo</option>
                  <option value="messenger">Messenger</option>
                  <option value="telegram">Telegram</option>
                </select>
              </div>

              <div>
                <label className="block text-sm text-gray-600 mb-1">Channel User ID *</label>
                <input
                  type="text"
                  required
                  placeholder="Zalo user ID"
                  value={linkForm.channel_user_id}
                  onChange={(e) => setLinkForm({ ...linkForm, channel_user_id: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 text-sm focus:outline-none focus:border-gray-400"
                />
              </div>

              <div>
                <label className="block text-sm text-gray-600 mb-1">Ten hien thi</label>
                <input
                  type="text"
                  placeholder="Ten (tuy chon)"
                  value={linkForm.channel_user_name}
                  onChange={(e) => setLinkForm({ ...linkForm, channel_user_name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 text-sm focus:outline-none focus:border-gray-400"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowLinkModal(false)}
                  className="flex-1 px-3 py-2 border border-gray-200 text-sm hover:bg-gray-50"
                >
                  Huy
                </button>
                <button
                  type="submit"
                  disabled={linkLoading}
                  className="flex-1 px-3 py-2 bg-gray-800 text-white text-sm hover:bg-gray-700 disabled:opacity-50"
                >
                  {linkLoading ? 'Dang link...' : 'Link'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Customer Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white w-full max-w-md m-4">
            <div className="px-4 py-3 border-b border-gray-200 flex justify-between items-center">
              <h2 className="font-medium">Tao Customer Account</h2>
              <button onClick={() => setShowCreateModal(false)} className="text-gray-400 hover:text-gray-600">
                X
              </button>
            </div>

            <form onSubmit={handleCreateCustomer} className="p-4 space-y-4">
              <div>
                <label className="block text-sm text-gray-600 mb-1">Username *</label>
                <input
                  type="text"
                  required
                  placeholder="customer_username"
                  value={createForm.username}
                  onChange={(e) => setCreateForm({ ...createForm, username: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 text-sm focus:outline-none focus:border-gray-400"
                />
              </div>

              <div>
                <label className="block text-sm text-gray-600 mb-1">Password *</label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={createForm.password}
                  onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 text-sm focus:outline-none focus:border-gray-400"
                />
              </div>

              <div>
                <label className="block text-sm text-gray-600 mb-1">Ho ten</label>
                <input
                  type="text"
                  placeholder="Ten khach hang"
                  value={createForm.full_name}
                  onChange={(e) => setCreateForm({ ...createForm, full_name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 text-sm focus:outline-none focus:border-gray-400"
                />
              </div>

              <div>
                <label className="block text-sm text-gray-600 mb-1">Phone</label>
                <input
                  type="text"
                  placeholder="0901234567"
                  value={createForm.phone}
                  onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 text-sm focus:outline-none focus:border-gray-400"
                />
              </div>

              <div>
                <label className="block text-sm text-gray-600 mb-1">Token Limit</label>
                <input
                  type="number"
                  placeholder="200000"
                  value={createForm.token_limit}
                  onChange={(e) => setCreateForm({ ...createForm, token_limit: parseInt(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border border-gray-200 text-sm focus:outline-none focus:border-gray-400"
                />
                <p className="text-xs text-gray-400 mt-1">0 = mac dinh (200,000 tokens/thang)</p>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 px-3 py-2 border border-gray-200 text-sm hover:bg-gray-50"
                >
                  Huy
                </button>
                <button
                  type="submit"
                  disabled={createLoading}
                  className="flex-1 px-3 py-2 bg-gray-800 text-white text-sm hover:bg-gray-700 disabled:opacity-50"
                >
                  {createLoading ? 'Dang tao...' : 'Tao'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
