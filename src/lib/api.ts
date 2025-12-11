/**
 * Nova AI Sales - API Client (Axios)
 */

import axios, { AxiosError } from 'axios';

const API_BASE_URL = `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api`;

// Create axios instance
export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    // Get session from localStorage if available
    const session = localStorage.getItem('nova_session');
    if (session) {
      try {
        const { sessionId } = JSON.parse(session);
        if (sessionId) {
          config.headers['X-Session-Id'] = sessionId;
        }
      } catch (e) {
        // Ignore
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    // Handle common errors
    if (error.response?.status === 401) {
      localStorage.removeItem('nova_session');
    }
    return Promise.reject(error);
  }
);

// ═══════════════════════════════════════════════════════════════════════════════
// AUTH API (Django endpoints)
// ═══════════════════════════════════════════════════════════════════════════════

export interface AdminLoginResponse {
  success: boolean;
  token?: string;
  admin_id?: number;
  username?: string;
  full_name?: string;
  is_superadmin?: boolean;
  error?: string;
}

export const adminAuthApi = {
  /**
   * Admin login
   */
  login: async (username: string, password: string): Promise<AdminLoginResponse> => {
    const response = await api.post('/auth/admin/login', { username, password });
    return response.data;
  },

  /**
   * Admin logout
   */
  logout: async () => {
    const token = localStorage.getItem('admin_token');
    if (token) {
      await api.post('/auth/admin/logout', {}, {
        headers: { 'X-Admin-Token': token }
      });
    }
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_user');
  },

  /**
   * Verify admin session
   */
  verify: async (): Promise<AdminLoginResponse> => {
    const token = localStorage.getItem('admin_token');
    if (!token) return { success: false, error: 'No token' };

    const response = await api.get('/auth/admin/verify', {
      headers: { 'X-Admin-Token': token }
    });
    return response.data;
  },

  /**
   * Get stored admin user
   */
  getStoredAdmin: () => {
    const stored = localStorage.getItem('admin_user');
    return stored ? JSON.parse(stored) : null;
  },

  /**
   * Save admin session
   */
  saveSession: (data: AdminLoginResponse) => {
    if (data.token) {
      localStorage.setItem('admin_token', data.token);
      localStorage.setItem('admin_user', JSON.stringify({
        admin_id: data.admin_id,
        username: data.username,
        full_name: data.full_name,
        is_superadmin: data.is_superadmin
      }));
    }
  }
};

// ═══════════════════════════════════════════════════════════════════════════════
// ADMIN USERS API (CRUD for superadmin)
// ═══════════════════════════════════════════════════════════════════════════════

export interface AdminUserItem {
  id: string;
  username: string;
  full_name: string | null;
  email: string | null;
  is_active: boolean;
  is_superadmin: boolean;
  last_login: string | null;
  created_at: string;
}

export interface AdminUserListResponse {
  success: boolean;
  data: AdminUserItem[];
  total: number;
  error?: string;
}

export interface AdminUserResponse {
  success: boolean;
  data?: AdminUserItem;
  error?: string;
}

const getAdminToken = () => localStorage.getItem('admin_token') || '';

export const adminUsersApi = {
  /**
   * List all admin users (superadmin only)
   */
  list: async (): Promise<AdminUserListResponse> => {
    const response = await api.get('/auth/admin/users', {
      headers: { 'X-Admin-Token': getAdminToken() }
    });
    return response.data;
  },

  /**
   * Create new admin user
   */
  create: async (data: {
    username: string;
    password: string;
    full_name?: string;
    email?: string;
    is_superadmin?: boolean;
  }): Promise<AdminUserResponse> => {
    const response = await api.post('/auth/admin/users', data, {
      headers: { 'X-Admin-Token': getAdminToken() }
    });
    return response.data;
  },

  /**
   * Update admin user
   */
  update: async (userId: string, data: {
    full_name?: string;
    email?: string;
    is_active?: boolean;
    is_superadmin?: boolean;
    password?: string;
  }): Promise<AdminUserResponse> => {
    const response = await api.put(`/auth/admin/users/${userId}`, data, {
      headers: { 'X-Admin-Token': getAdminToken() }
    });
    return response.data;
  },

  /**
   * Delete admin user
   */
  delete: async (userId: string): Promise<{ success: boolean; error?: string }> => {
    const response = await api.delete(`/auth/admin/users/${userId}`, {
      headers: { 'X-Admin-Token': getAdminToken() }
    });
    return response.data;
  }
};

export const authApi = {
  /**
   * Register new customer with phone + PIN
   */
  register: async (phone: string, pin: string, fullName?: string) => {
    const response = await api.post('/auth/register', { phone, pin, full_name: fullName });
    return response.data;
  },

  /**
   * Login with phone + PIN to restore chat history
   */
  login: async (phone: string, pin: string) => {
    const response = await api.post('/auth/login', { phone, pin });
    return response.data;
  },

  /**
   * Start anonymous chat (no login, chat not saved)
   */
  startAnonymousChat: async (channel: string = 'web') => {
    const response = await api.post('/auth/start-chat', { channel });
    return response.data;
  },

  /**
   * Verify if session token is valid
   */
  verifySession: async (sessionToken: string) => {
    const response = await api.post('/auth/verify-session', { session_token: sessionToken });
    return response.data;
  },

  /**
   * Logout from session (clear local storage)
   */
  logout: async () => {
    localStorage.removeItem('nova_session');
    return { success: true };
  },

  // ═══════════════════════════════════════════════════════════════════════════════
  // Phone + PIN Flow (for ChatWidget)
  // ═══════════════════════════════════════════════════════════════════════════════

  /**
   * Check if phone exists, create customer if not, return PIN status
   */
  checkPhone: async (phone: string) => {
    const response = await api.post('/auth/check-phone', { phone });
    return response.data;
  },

  /**
   * Create PIN for customer (6-digit)
   */
  createPin: async (customerId: string, pin: string) => {
    const response = await api.post('/auth/create-pin', { customer_id: customerId, pin });
    return response.data;
  },

  /**
   * Verify PIN and create session
   */
  verifyPin: async (customerId: string, pin: string, frontendSessionId?: string) => {
    const response = await api.post('/auth/verify-pin', {
      customer_id: customerId,
      pin,
      frontend_session_id: frontendSessionId,
    });
    return response.data;
  },
};

// ═══════════════════════════════════════════════════════════════════════════════
// UPLOAD API
// ═══════════════════════════════════════════════════════════════════════════════

export interface FileAttachment {
  id: string;
  originalName: string;
  filename: string;
  mimetype: string;
  size: number;
  path: string;
  url: string;
  isImage: boolean;
  thumbnail?: string;
  base64?: string;
  metadata?: {
    width?: number;
    height?: number;
    format?: string;
  };
}

export const uploadApi = {
  /**
   * Upload multiple files
   */
  uploadFiles: async (files: File[]): Promise<{ success: boolean; data: { files: FileAttachment[]; count: number } }> => {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append('files', file);
    });

    const response = await api.post('/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  /**
   * Upload multiple images only
   */
  uploadImages: async (files: File[]): Promise<{ success: boolean; data: { images: FileAttachment[]; count: number } }> => {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append('images', file);
    });

    const response = await api.post('/upload/images', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  /**
   * Delete uploaded file
   */
  deleteFile: async (dateDir: string, filename: string) => {
    const response = await api.delete(`/upload/${dateDir}/${filename}`);
    return response.data;
  },
};

// ═══════════════════════════════════════════════════════════════════════════════
// CHAT API (Django endpoints)
// ═══════════════════════════════════════════════════════════════════════════════

export const chatApi = {
  /**
   * Send message to AI (with optional attachments)
   * Timeout increased to 90s for AI processing + knowledge retrieval + funnel analysis
   */
  sendMessage: async (data: {
    message: string;
    channel?: string;
    channelUserId?: string;
    conversationId?: string;
    customerId?: string;
    phone?: string;
    attachments?: FileAttachment[];
  }) => {
    const response = await api.post('/ai/chat', {
      message: data.message,
      channel: data.channel || 'web',
      channel_user_id: data.channelUserId || data.customerId,
      conversation_id: data.conversationId,
    }, {
      timeout: 90000, // 90 seconds for AI processing
    });
    return { success: true, data: response.data };
  },

  /**
   * Get messages from a conversation
   */
  getConversationMessages: async (conversationId: string, limit?: number) => {
    const response = await api.get(`/ai/conversations/${conversationId}/messages`, {
      params: { limit: limit || 50 },
    });
    return { success: true, data: response.data };
  },

  /**
   * Get chat history for a conversation
   */
  getHistory: async (conversationId: string, limit?: number) => {
    try {
      const response = await api.get(`/ai/conversations/${conversationId}/messages`, {
        params: { limit: limit || 50 }
      });
      return {
        success: true,
        data: {
          messages: response.data.messages || [],
          conversationId: response.data.conversation_id
        }
      };
    } catch {
      return { success: false, data: { messages: [] } };
    }
  },

  /**
   * Link phone number to conversation (for guest users on close)
   */
  linkPhoneToConversation: async (conversationId: string, phone: string) => {
    const response = await api.post(`/admin/chat-history/${conversationId}/update-phone`, null, {
      params: { phone }
    });
    return response.data;
  },

  /**
   * Toggle AI on/off for a specific conversation
   */
  toggleAI: async (conversationId: string, disable: boolean) => {
    const response = await api.post(`/ai/conversations/${conversationId}/toggle-ai`, null, {
      params: { disable }
    });
    return response.data;
  },

  /**
   * Admin sends a direct reply to conversation (bypasses AI)
   */
  adminReply: async (conversationId: string, message: string) => {
    const response = await api.post(`/ai/conversations/${conversationId}/admin-reply`, null, {
      params: { message }
    });
    return response.data;
  },

  /**
   * Get all conversations for customer
   */
  getConversations: async (customerId: string, limit?: number) => {
    // Conversations are returned from login response
    return { success: false, data: { conversations: [] } };
  },

  /**
   * Get specific conversation with messages
   */
  getConversation: async (conversationId: string) => {
    const response = await api.get(`/ai/conversations/${conversationId}/messages`);
    return { success: true, data: response.data };
  },

  /**
   * End conversation
   */
  endConversation: async (
    conversationId: string,
    data?: { resolutionType?: string; satisfactionRating?: number }
  ) => {
    // Not implemented in Django yet
    return { success: true };
  },

  /**
   * Request handoff to human
   */
  requestHandoff: async (conversationId: string, reason?: string) => {
    // Not implemented in Django yet
    return { success: true };
  },
};

// ═══════════════════════════════════════════════════════════════════════════════
// ADMIN API
// ═══════════════════════════════════════════════════════════════════════════════

export const adminApi = {
  // Dashboard
  getStats: async () => {
    const response = await api.get('/admin/dashboard/stats');
    return response.data;
  },

  getRecentConversations: async () => {
    const response = await api.get('/admin/dashboard/recent-conversations');
    return response.data;
  },

  // Chat History
  getChatHistory: async (params?: {
    limit?: number;
    offset?: number;
    channel?: string;
    search?: string;
    has_phone?: boolean;
    status?: string;
    days?: number;
  }) => {
    const response = await api.get('/admin/chat-history', { params });
    return response.data;
  },

  getChatDetail: async (conversationId: string, messageLimit?: number) => {
    const response = await api.get(`/admin/chat-history/${conversationId}`, {
      params: { message_limit: messageLimit }
    });
    return response.data;
  },

  updateConversationPhone: async (conversationId: string, phone: string) => {
    const response = await api.post(`/admin/chat-history/${conversationId}/update-phone`, null, {
      params: { phone }
    });
    return response.data;
  },

  // Import phones from Excel/CSV
  importPhones: async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post('/admin/import-phones', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  },

  // List customers
  listCustomers: async (params?: {
    limit?: number;
    offset?: number;
    search?: string;
    has_phone?: boolean;
  }) => {
    const response = await api.get('/admin/customers/list', { params });
    return response.data;
  },

  // Products
  getProducts: async (params?: {
    status?: string;
    categoryId?: string;
    search?: string;
    limit?: number;
    offset?: number;
  }) => {
    const response = await api.get('/admin/products', { params });
    return response.data;
  },

  getProduct: async (id: string) => {
    const response = await api.get(`/admin/products/${id}`);
    return response.data;
  },

  createProduct: async (data: any) => {
    const response = await api.post('/admin/products', data);
    return response.data;
  },

  updateProduct: async (id: string, data: any) => {
    const response = await api.put(`/admin/products/${id}`, data);
    return response.data;
  },

  deleteProduct: async (id: string) => {
    const response = await api.delete(`/admin/products/${id}`);
    return response.data;
  },

  // Categories
  getCategories: async () => {
    const response = await api.get('/admin/categories');
    return response.data;
  },

  createCategory: async (data: any) => {
    const response = await api.post('/admin/categories', data);
    return response.data;
  },

  // FAQs
  getFaqs: async () => {
    const response = await api.get('/admin/faqs');
    return response.data;
  },

  createFaq: async (data: any) => {
    const response = await api.post('/admin/faqs', data);
    return response.data;
  },

  updateFaq: async (id: string, data: any) => {
    const response = await api.put(`/admin/faqs/${id}`, data);
    return response.data;
  },

  deleteFaq: async (id: string) => {
    const response = await api.delete(`/admin/faqs/${id}`);
    return response.data;
  },

  // Policies
  getPolicies: async () => {
    const response = await api.get('/admin/policies');
    return response.data;
  },

  createPolicy: async (data: any) => {
    const response = await api.post('/admin/policies', data);
    return response.data;
  },

  updatePolicy: async (id: string, data: any) => {
    const response = await api.put(`/admin/policies/${id}`, data);
    return response.data;
  },

  // Customers
  getCustomers: async (params?: {
    type?: string;
    search?: string;
    limit?: number;
    offset?: number;
  }) => {
    const response = await api.get('/admin/customers', { params });
    return response.data;
  },

  getCustomer: async (id: string) => {
    const response = await api.get(`/admin/customers/${id}`);
    return response.data;
  },

  // Complaints
  getComplaints: async (params?: {
    status?: string;
    priority?: string;
    limit?: number;
    offset?: number;
  }) => {
    const response = await api.get('/admin/complaints', { params });
    return response.data;
  },

  updateComplaint: async (id: string, data: any) => {
    const response = await api.put(`/admin/complaints/${id}`, data);
    return response.data;
  },

  // AI Knowledge
  reindexKnowledgeBase: async () => {
    const response = await api.post('/admin/ai/reindex');
    return response.data;
  },
};

// ═══════════════════════════════════════════════════════════════════════════════
// KNOWLEDGE API (Django endpoints)
// ═══════════════════════════════════════════════════════════════════════════════

export const knowledgeApi = {
  /**
   * List all documents
   */
  getDocuments: async (params?: {
    category?: string;
    status?: string;
    limit?: number;
    offset?: number;
  }) => {
    const response = await api.get('/knowledge/documents', { params });
    return response.data;
  },

  /**
   * Get document details with chunks
   */
  getDocument: async (documentId: string) => {
    const response = await api.get(`/knowledge/documents/${documentId}`);
    return response.data;
  },

  /**
   * Upload document (PDF, DOCX, TXT, images)
   */
  uploadDocument: async (file: File, title: string, category?: string, tags?: string, description?: string) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('title', title);
    if (category) formData.append('category', category);
    if (tags) formData.append('tags', tags);
    if (description) formData.append('description', description);

    const response = await api.post('/knowledge/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  /**
   * Upload from web URL
   */
  uploadFromUrl: async (url: string, title?: string, category?: string, tags?: string[]) => {
    const response = await api.post('/knowledge/upload-url', { url, title, category, tags });
    return response.data;
  },

  /**
   * Process document: extract text, AI analysis, create chunks with embeddings
   */
  processDocument: async (documentId: string) => {
    const response = await api.post(`/knowledge/process/${documentId}`);
    return response.data;
  },

  /**
   * Delete document and all its chunks
   */
  deleteDocument: async (documentId: string) => {
    const response = await api.delete(`/knowledge/documents/${documentId}`);
    return response.data;
  },

  /**
   * Semantic search in knowledge base
   */
  search: async (query: string, limit?: number, category?: string, dataType?: string) => {
    const response = await api.post('/knowledge/search', {
      query,
      limit: limit || 5,
      category,
      data_type: dataType,
    });
    return response.data;
  },
};

// ═══════════════════════════════════════════════════════════════════════════════
// CUSTOMERS API (Token management, Channel linking)
// ═══════════════════════════════════════════════════════════════════════════════

export interface CustomerChannel {
  type: string;
  user_id: string;
  user_name: string | null;
  is_primary: boolean;
  linked_at: string | null;
  last_used_at: string | null;
}

export interface CustomerDetail {
  id: number;
  full_name: string | null;
  phone: string | null;
  tier: string;
  token_limit: number;
  tokens_this_month: number;
  tokens_remaining: number;
  total_tokens_used: number;
  total_cost: number;
  total_requests: number;
  is_blocked: boolean;
  blocked_reason: string | null;
  channels: CustomerChannel[];
  created_at: string | null;
}

export interface CustomerListItem {
  id: number;
  full_name: string | null;
  phone: string | null;
  tier: string;
  token_limit: number;
  tokens_this_month: number;
  total_tokens_used: number;
  total_requests: number;
  is_blocked: boolean;
  channels_count: number;
  created_at: string | null;
  // New fields for username/password auth
  username: string | null;
  zalo_id: string | null;
  zalo_name: string | null;
}

export interface CustomerListResponse {
  total: number;
  limit: number;
  offset: number;
  customers: CustomerListItem[];
}

export interface CustomerStats {
  total_customers: number;
  blocked_customers: number;
  active_customers: number;
  total_linked_channels: number;
  total_tokens_used: number;
  total_cost: number;
  total_requests: number;
  avg_tokens_per_customer: number;
}

export const customersApi = {
  /**
   * List customers with pagination and search
   */
  list: async (params?: {
    limit?: number;
    offset?: number;
    search?: string;
    blocked_only?: boolean;
  }): Promise<CustomerListResponse> => {
    const response = await api.get('/customers/', { params });
    return response.data;
  },

  /**
   * Get customer details with all linked channels
   */
  get: async (customerId: string | number): Promise<CustomerDetail> => {
    const response = await api.get(`/customers/${customerId}`);
    return response.data;
  },

  /**
   * Get customer by channel (Zalo ID)
   */
  getByChannel: async (channelType: string, channelUserId: string): Promise<CustomerDetail> => {
    const response = await api.get(`/customers/by-channel/${channelType}/${channelUserId}`);
    return response.data;
  },

  /**
   * Link new channel (Zalo account) to customer
   */
  linkChannel: async (data: {
    phone: string;
    channel_type: string;
    channel_user_id: string;
    channel_user_name?: string;
  }) => {
    const response = await api.post('/customers/link-channel', data);
    return response.data;
  },

  /**
   * Set token limit for customer (0 = default 200k)
   */
  setTokenLimit: async (customerId: string | number, limit: number) => {
    const response = await api.put(`/customers/${customerId}/token-limit`, { limit });
    return response.data;
  },

  /**
   * Block customer
   */
  block: async (customerId: string | number, reason?: string) => {
    const response = await api.post(`/customers/${customerId}/block`, { reason });
    return response.data;
  },

  /**
   * Unblock customer
   */
  unblock: async (customerId: string | number) => {
    const response = await api.post(`/customers/${customerId}/unblock`);
    return response.data;
  },

  /**
   * Deactivate a channel (when Zalo is banned)
   */
  deactivateChannel: async (channelType: string, channelUserId: string) => {
    const response = await api.delete(`/customers/channels/${channelType}/${channelUserId}`);
    return response.data;
  },

  /**
   * Get overall stats summary
   */
  getStats: async (): Promise<CustomerStats> => {
    const response = await api.get('/customers/stats/summary');
    return response.data;
  },

  /**
   * Create new customer account (Admin)
   */
  create: async (data: {
    username: string;
    password: string;
    full_name?: string;
    phone?: string;
    token_limit?: number;
  }) => {
    const response = await api.post('/customers/create', data);
    return response.data;
  },

  /**
   * Reset Zalo link for customer (Admin)
   */
  resetZalo: async (customerId: number) => {
    const response = await api.post(`/customers/${customerId}/reset-zalo`);
    return response.data;
  },
};

// ═══════════════════════════════════════════════════════════════════════════════
// TAKEOVER API (Human takeover when customer is frustrated)
// ═══════════════════════════════════════════════════════════════════════════════

export interface TakeoverRequest {
  id: string;  // UUID
  conversation_id: string;
  customer_name: string | null;
  channel_type: string;
  channel_user_id: string | null;
  frustration_score: number;
  frustration_signals: string[];
  last_customer_message: string;
  status: 'pending' | 'acknowledged' | 'taken_over' | 'dismissed' | 'expired';
  created_at: string;
  acknowledged_by: string | null;
  taken_over_by: string | null;
}

export interface TakeoverListResponse {
  success: boolean;
  pending_count: number;
  active_count: number;
  requests: TakeoverRequest[];
}

export interface TakeoverMessage {
  id: string;
  role: 'customer' | 'assistant' | 'staff' | 'system';
  content: string;
  created_at: string;
  metadata: Record<string, unknown>;
}

export interface TakeoverConversation {
  id: string;
  channel_type: string;
  handled_by: 'ai' | 'human';
  takeover_admin: string | null;
  frustration_score: number;
  status: string;
}

export interface TakeoverMessagesResponse {
  success: boolean;
  conversation: TakeoverConversation | null;
  messages: TakeoverMessage[];
  error?: string;
}

export interface TakeoverStats {
  total_requests: number;
  pending: number;
  active_takeovers: number;
  today_requests: number;
  week_requests: number;
  avg_frustration_score: number;
}

export const takeoverApi = {
  /**
   * List takeover requests (pending + active)
   */
  listRequests: async (status?: string): Promise<TakeoverListResponse> => {
    const response = await api.get('/takeover/requests', {
      params: { status },
      headers: { 'X-Admin-Token': getAdminToken() }
    });
    return response.data;
  },

  /**
   * Acknowledge a takeover request
   */
  acknowledge: async (requestId: string) => {
    const response = await api.post(`/takeover/requests/${requestId}/acknowledge`, {}, {
      headers: { 'X-Admin-Token': getAdminToken() }
    });
    return response.data;
  },

  /**
   * Dismiss a takeover request (false positive)
   */
  dismiss: async (requestId: string, reason?: string) => {
    const response = await api.post(`/takeover/requests/${requestId}/dismiss`, { reason }, {
      headers: { 'X-Admin-Token': getAdminToken() }
    });
    return response.data;
  },

  /**
   * Take over a conversation
   */
  takeover: async (conversationId: string) => {
    const response = await api.post(`/takeover/conversations/${conversationId}/takeover`, {}, {
      headers: { 'X-Admin-Token': getAdminToken() }
    });
    return response.data;
  },

  /**
   * Send message as admin during takeover
   */
  sendMessage: async (conversationId: string, content: string) => {
    const response = await api.post(`/takeover/conversations/${conversationId}/message`, { content }, {
      headers: { 'X-Admin-Token': getAdminToken() }
    });
    return response.data;
  },

  /**
   * Resume AI for a conversation
   */
  resumeAI: async (conversationId: string, notes?: string) => {
    const response = await api.post(`/takeover/conversations/${conversationId}/resume-ai`, { notes }, {
      headers: { 'X-Admin-Token': getAdminToken() }
    });
    return response.data;
  },

  /**
   * Get conversation messages for takeover panel
   */
  getMessages: async (conversationId: string, limit?: number): Promise<TakeoverMessagesResponse> => {
    const response = await api.get(`/takeover/conversations/${conversationId}/messages`, {
      params: { limit: limit || 50 },
      headers: { 'X-Admin-Token': getAdminToken() }
    });
    return response.data;
  },

  /**
   * Get takeover statistics
   */
  getStats: async (): Promise<{ success: boolean; stats: TakeoverStats }> => {
    const response = await api.get('/takeover/stats', {
      headers: { 'X-Admin-Token': getAdminToken() }
    });
    return response.data;
  },
};

export default api;
