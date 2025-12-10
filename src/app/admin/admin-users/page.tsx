'use client';

import React, { useEffect, useState } from 'react';
import { Plus, X, Eye, EyeOff } from 'lucide-react';
import { adminUsersApi, adminAuthApi } from '@/lib/api';
import type { AdminUserItem } from '@/lib/api';
import toast from 'react-hot-toast';
import AdminLayout from '@/components/admin/AdminLayout';

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSuperadmin, setIsSuperadmin] = useState(false);
  const [currentAdminId, setCurrentAdminId] = useState<string | null>(null);

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUserItem | null>(null);

  // Form states
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    full_name: '',
    email: '',
    is_superadmin: false,
  });
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    checkPermissionAndLoad();
  }, []);

  const checkPermissionAndLoad = async () => {
    try {
      const result = await adminAuthApi.verify();
      if (result.success && result.is_superadmin) {
        setIsSuperadmin(true);
        setCurrentAdminId(result.admin_id?.toString() || null);
        loadUsers();
      } else {
        setIsSuperadmin(false);
        setLoading(false);
      }
    } catch {
      setLoading(false);
    }
  };

  const loadUsers = async () => {
    try {
      const result = await adminUsersApi.list();
      if (result.success) {
        setUsers(result.data);
      } else {
        toast.error(result.error || 'Load that bai');
      }
    } catch {
      toast.error('Load that bai');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    if (!formData.username || !formData.password) {
      toast.error('Can nhap username va password');
      return;
    }

    try {
      const result = await adminUsersApi.create({
        username: formData.username,
        password: formData.password,
        full_name: formData.full_name || undefined,
        email: formData.email || undefined,
        is_superadmin: formData.is_superadmin,
      });

      if (result.success && result.data) {
        setUsers([result.data, ...users]);
        setShowCreateModal(false);
        resetForm();
        toast.success('Tao thanh cong');
      } else {
        toast.error(result.error || 'Tao that bai');
      }
    } catch {
      toast.error('Tao that bai');
    }
  };

  const handleUpdate = async () => {
    if (!editingUser) return;

    try {
      const updateData: {
        full_name?: string;
        email?: string;
        is_superadmin?: boolean;
        password?: string;
      } = {
        full_name: formData.full_name || undefined,
        email: formData.email || undefined,
        is_superadmin: formData.is_superadmin,
      };

      if (formData.password) {
        updateData.password = formData.password;
      }

      const result = await adminUsersApi.update(editingUser.id, updateData);

      if (result.success && result.data) {
        setUsers(users.map(u => u.id === editingUser.id ? result.data! : u));
        setShowEditModal(false);
        setEditingUser(null);
        resetForm();
        toast.success('Cap nhat thanh cong');
      } else {
        toast.error(result.error || 'Cap nhat that bai');
      }
    } catch {
      toast.error('Cap nhat that bai');
    }
  };

  const handleToggleActive = async (user: AdminUserItem) => {
    // Prevent self-deactivate
    if (user.id === currentAdminId && user.is_active) {
      toast.error('Khong the tu deactivate chinh minh');
      return;
    }

    try {
      const result = await adminUsersApi.update(user.id, { is_active: !user.is_active });
      if (result.success && result.data) {
        setUsers(users.map(u => u.id === user.id ? result.data! : u));
        toast.success(user.is_active ? 'Da deactivate' : 'Da activate');
      } else {
        toast.error(result.error || 'Cap nhat that bai');
      }
    } catch {
      toast.error('Cap nhat that bai');
    }
  };

  const handleDelete = async (user: AdminUserItem) => {
    // Prevent self-delete
    if (user.id === currentAdminId) {
      toast.error('Khong the tu xoa chinh minh');
      return;
    }

    if (!confirm(`Xoa "${user.username}"?`)) return;

    try {
      const result = await adminUsersApi.delete(user.id);
      if (result.success) {
        setUsers(users.filter(u => u.id !== user.id));
        toast.success('Xoa thanh cong');
      } else {
        toast.error(result.error || 'Xoa that bai');
      }
    } catch {
      toast.error('Xoa that bai');
    }
  };

  const openEditModal = (user: AdminUserItem) => {
    setEditingUser(user);
    setFormData({
      username: user.username,
      password: '',
      full_name: user.full_name || '',
      email: user.email || '',
      is_superadmin: user.is_superadmin,
    });
    setShowEditModal(true);
  };

  const resetForm = () => {
    setFormData({
      username: '',
      password: '',
      full_name: '',
      email: '',
      is_superadmin: false,
    });
    setShowPassword(false);
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleString('vi-VN');
  };

  if (!isSuperadmin && !loading) {
    return (
      <AdminLayout title="Quan ly Admin" subtitle="Danh sach tai khoan admin">
        <div className="bg-white border border-gray-200 p-8 text-center">
          <p className="text-red-600 font-medium">Khong co quyen truy cap. Chi superadmin moi quan ly duoc.</p>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout
      title="Quan ly Admin"
      subtitle={`${users.length} tai khoan`}
      actions={
        <button
          onClick={() => { resetForm(); setShowCreateModal(true); }}
          className="flex items-center gap-2 px-3 py-1.5 bg-gray-800 text-white text-sm hover:bg-gray-700"
        >
          <Plus className="w-4 h-4" />
          Them Admin
        </button>
      }
    >
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <p className="text-gray-500">Dang tai...</p>
        </div>
      ) : (
        <div className="bg-white border border-gray-200">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Username</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Ho ten</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Email</th>
                <th className="px-4 py-3 text-center font-medium text-gray-600">Role</th>
                <th className="px-4 py-3 text-center font-medium text-gray-600">Trang thai</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Login cuoi</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Tao luc</th>
                <th className="px-4 py-3 text-right font-medium text-gray-600">Thao tac</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {users.map((user) => {
                const isCurrentUser = user.id === currentAdminId;
                return (
                  <tr key={user.id} className={`hover:bg-gray-50 ${isCurrentUser ? 'bg-blue-50' : ''}`}>
                    <td className="px-4 py-3 font-mono">
                      {user.username}
                      {isCurrentUser && <span className="ml-2 text-blue-600 text-xs">(ban)</span>}
                    </td>
                    <td className="px-4 py-3">{user.full_name || '-'}</td>
                    <td className="px-4 py-3 text-gray-500">{user.email || '-'}</td>
                    <td className="px-4 py-3 text-center">
                      {user.is_superadmin ? (
                        <span className="text-purple-700 font-medium">Superadmin</span>
                      ) : (
                        <span className="text-gray-600">Admin</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {user.is_active ? (
                        <span className="text-green-700">Active</span>
                      ) : (
                        <span className="text-red-600">Inactive</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs font-mono">
                      {formatDate(user.last_login)}
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs font-mono">
                      {formatDate(user.created_at)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => openEditModal(user)}
                          className="px-2 py-1 text-xs text-blue-600 hover:bg-blue-50 border border-blue-200"
                        >
                          Sua
                        </button>
                        <button
                          onClick={() => handleToggleActive(user)}
                          disabled={isCurrentUser && user.is_active}
                          className={`px-2 py-1 text-xs border ${
                            user.is_active
                              ? 'text-amber-600 hover:bg-amber-50 border-amber-200'
                              : 'text-green-600 hover:bg-green-50 border-green-200'
                          } ${isCurrentUser && user.is_active ? 'opacity-50 cursor-not-allowed' : ''}`}
                          title={isCurrentUser && user.is_active ? 'Khong the tu deactivate' : ''}
                        >
                          {user.is_active ? 'Deact' : 'Active'}
                        </button>
                        <button
                          onClick={() => handleDelete(user)}
                          disabled={isCurrentUser}
                          className={`px-2 py-1 text-xs text-red-600 hover:bg-red-50 border border-red-200 ${
                            isCurrentUser ? 'opacity-50 cursor-not-allowed' : ''
                          }`}
                          title={isCurrentUser ? 'Khong the tu xoa' : ''}
                        >
                          Xoa
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {users.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-gray-500">
                    Chua co admin nao
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white w-full max-w-md m-4">
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
              <h2 className="font-medium">Tao Admin moi</h2>
              <button onClick={() => setShowCreateModal(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 space-y-4">
              <div>
                <label className="block text-sm text-gray-600 mb-1">Username *</label>
                <input
                  type="text"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 text-sm focus:outline-none focus:border-gray-400"
                />
              </div>

              <div>
                <label className="block text-sm text-gray-600 mb-1">Password *</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-200 text-sm focus:outline-none focus:border-gray-400 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm text-gray-600 mb-1">Ho ten</label>
                <input
                  type="text"
                  value={formData.full_name}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 text-sm focus:outline-none focus:border-gray-400"
                />
              </div>

              <div>
                <label className="block text-sm text-gray-600 mb-1">Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 text-sm focus:outline-none focus:border-gray-400"
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="is_superadmin"
                  checked={formData.is_superadmin}
                  onChange={(e) => setFormData({ ...formData, is_superadmin: e.target.checked })}
                  className="w-4 h-4"
                />
                <label htmlFor="is_superadmin" className="text-sm text-gray-600">
                  Superadmin (quyen cao nhat)
                </label>
              </div>
            </div>

            <div className="flex gap-2 px-4 py-3 border-t border-gray-200 bg-gray-50">
              <button
                onClick={() => setShowCreateModal(false)}
                className="flex-1 px-3 py-2 border border-gray-200 text-sm hover:bg-gray-100"
              >
                Huy
              </button>
              <button
                onClick={handleCreate}
                className="flex-1 px-3 py-2 bg-gray-800 text-white text-sm hover:bg-gray-700"
              >
                Tao
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {showEditModal && editingUser && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white w-full max-w-md m-4">
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
              <h2 className="font-medium">Sua Admin: {editingUser.username}</h2>
              <button onClick={() => { setShowEditModal(false); setEditingUser(null); }} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 space-y-4">
              <div>
                <label className="block text-sm text-gray-600 mb-1">Username</label>
                <input
                  type="text"
                  value={formData.username}
                  disabled
                  className="w-full px-3 py-2 border border-gray-200 text-sm bg-gray-100 text-gray-500"
                />
              </div>

              <div>
                <label className="block text-sm text-gray-600 mb-1">Mat khau moi (de trong neu khong doi)</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-200 text-sm focus:outline-none focus:border-gray-400 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm text-gray-600 mb-1">Ho ten</label>
                <input
                  type="text"
                  value={formData.full_name}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 text-sm focus:outline-none focus:border-gray-400"
                />
              </div>

              <div>
                <label className="block text-sm text-gray-600 mb-1">Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 text-sm focus:outline-none focus:border-gray-400"
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="edit_is_superadmin"
                  checked={formData.is_superadmin}
                  onChange={(e) => setFormData({ ...formData, is_superadmin: e.target.checked })}
                  disabled={editingUser.id === currentAdminId}
                  className="w-4 h-4"
                />
                <label htmlFor="edit_is_superadmin" className="text-sm text-gray-600">
                  Superadmin (quyen cao nhat)
                  {editingUser.id === currentAdminId && <span className="text-red-500 ml-1">(khong the tu bo quyen)</span>}
                </label>
              </div>
            </div>

            <div className="flex gap-2 px-4 py-3 border-t border-gray-200 bg-gray-50">
              <button
                onClick={() => { setShowEditModal(false); setEditingUser(null); }}
                className="flex-1 px-3 py-2 border border-gray-200 text-sm hover:bg-gray-100"
              >
                Huy
              </button>
              <button
                onClick={handleUpdate}
                className="flex-1 px-3 py-2 bg-gray-800 text-white text-sm hover:bg-gray-700"
              >
                Luu
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
