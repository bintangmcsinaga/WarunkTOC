import type {
  AdminOrder,
  AdminSettingsResponse,
  AdminUser,
  Category,
  DashboardData,
  OrderStatus,
  Product,
  PublicOrder,
  StockLogEntry,
  StockLogType,
  StoreSettings,
} from '../types';

import { getApiBaseUrl } from '../config/runtimeEnv';

const ADMIN_TOKEN_KEY = 'wtoc_admin_token';

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(message: string, status = 400, code = 'API_ERROR', details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function getStoredAdminToken(): string | null {
  try {
    return localStorage.getItem(ADMIN_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredAdminToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(ADMIN_TOKEN_KEY, token);
    } else {
      localStorage.removeItem(ADMIN_TOKEN_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

async function request<T>(
  path: string,
  options: RequestInit & { auth?: boolean } = {}
): Promise<T> {
  const { auth = false, headers: customHeaders, ...rest } = options;
  const headers = new Headers(customHeaders);

  if (!(rest.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (auth) {
    const token = getStoredAdminToken();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    ...rest,
    headers,
    credentials: 'include',
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok || !payload?.success) {
    const errMsg =
      payload?.error?.message ||
      payload?.message ||
      `Permintaan gagal (HTTP ${response.status})`;
    const errCode = payload?.error?.code || 'REQUEST_FAILED';
    throw new ApiError(errMsg, response.status, errCode, payload?.error?.details);
  }

  return payload.data as T;
}

// ==================== PUBLIC API ====================

export const publicApi = {
  getCategories: () => request<Category[]>('/api/categories'),

  getProducts: (params?: { category?: string; search?: string }) => {
    const qs = new URLSearchParams();
    if (params?.category) qs.set('category', params.category);
    if (params?.search) qs.set('search', params.search);
    const query = qs.toString();
    return request<Product[]>(`/api/products${query ? `?${query}` : ''}`);
  },

  getProductDetail: (id: string) => request<Product>(`/api/products/${id}`),

  getSettings: () => request<StoreSettings>('/api/settings'),

  createOrder: (body: {
    customerName: string;
    items: Array<{ productId: string; quantity: number }>;
    idempotencyKey?: string;
  }) =>
    request<PublicOrder>('/api/orders', {
      method: 'POST',
      headers: body.idempotencyKey ? { 'Idempotency-Key': body.idempotencyKey } : undefined,
      body: JSON.stringify(body),
    }),

  getOrderStatus: (orderNumber: string) =>
    request<PublicOrder>(`/api/orders/${encodeURIComponent(orderNumber.replace(/^#/, ''))}`),
};

// ==================== ADMIN API ====================

export const adminApi = {
  login: (username: string, password: string) =>
    request<{ token: string; admin: AdminUser }>('/api/admin/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),

  logout: () =>
    request<unknown>('/api/admin/auth/logout', {
      method: 'POST',
      auth: true,
    }).catch(() => undefined),

  me: () =>
    request<{ admin: AdminUser }>('/api/admin/auth/me', {
      auth: true,
    }),

  getDashboard: () =>
    request<DashboardData>('/api/admin/dashboard', {
      auth: true,
    }),

  // Products
  getProducts: (params?: { search?: string; categoryId?: string; status?: string }) => {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.categoryId) qs.set('categoryId', params.categoryId);
    if (params?.status) qs.set('status', params.status);
    const query = qs.toString();
    return request<Product[]>(`/api/admin/products${query ? `?${query}` : ''}`, {
      auth: true,
    });
  },

  createProduct: (formData: FormData) =>
    request<Product>('/api/admin/products', {
      method: 'POST',
      body: formData,
      auth: true,
    }),

  updateProduct: (id: string, formData: FormData) =>
    request<Product>(`/api/admin/products/${id}`, {
      method: 'PUT',
      body: formData,
      auth: true,
    }),

  deleteProduct: (id: string, permanent = false) =>
    request<unknown>(`/api/admin/products/${id}${permanent ? '?permanent=true' : ''}`, {
      method: 'DELETE',
      auth: true,
    }),

  // Categories
  getCategories: () =>
    request<Category[]>('/api/admin/categories', {
      auth: true,
    }),

  createCategory: (body: {
    name: string;
    description?: string;
    sortOrder?: number;
    isActive?: boolean;
  }) =>
    request<Category>('/api/admin/categories', {
      method: 'POST',
      body: JSON.stringify(body),
      auth: true,
    }),

  updateCategory: (
    id: string,
    body: { name?: string; description?: string; sortOrder?: number; isActive?: boolean }
  ) =>
    request<Category>(`/api/admin/categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
      auth: true,
    }),

  deleteCategory: (id: string) =>
    request<unknown>(`/api/admin/categories/${id}`, {
      method: 'DELETE',
      auth: true,
    }),

  // Stock
  getStockList: (params?: { status?: string; search?: string }) => {
    const qs = new URLSearchParams();
    if (params?.status) qs.set('status', params.status);
    if (params?.search) qs.set('search', params.search);
    const query = qs.toString();
    return request<Product[]>(`/api/admin/stock${query ? `?${query}` : ''}`, {
      auth: true,
    });
  },

  adjustStock: (body: {
    productId: string;
    type: StockLogType;
    quantity: number;
    reason?: string;
    lowStockThreshold?: number;
  }) =>
    request<{ product: Product; log: StockLogEntry }>('/api/admin/stock/adjust', {
      method: 'POST',
      body: JSON.stringify(body),
      auth: true,
    }),

  getStockLogs: (params?: { productId?: string; type?: string; limit?: number }) => {
    const qs = new URLSearchParams();
    if (params?.productId) qs.set('productId', params.productId);
    if (params?.type) qs.set('type', params.type);
    if (params?.limit) qs.set('limit', String(params.limit));
    const query = qs.toString();
    return request<StockLogEntry[]>(`/api/admin/stock/logs${query ? `?${query}` : ''}`, {
      auth: true,
    });
  },

  // Orders
  getOrders: (params?: { search?: string; status?: string; dateFrom?: string; dateTo?: string }) => {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.status) qs.set('status', params.status);
    if (params?.dateFrom) qs.set('dateFrom', params.dateFrom);
    if (params?.dateTo) qs.set('dateTo', params.dateTo);
    const query = qs.toString();
    return request<AdminOrder[]>(`/api/admin/orders${query ? `?${query}` : ''}`, {
      auth: true,
    });
  },

  getOrderDetail: (id: string) =>
    request<AdminOrder>(`/api/admin/orders/${id}`, {
      auth: true,
    }),

  updateOrderStatus: (id: string, status: OrderStatus, note?: string) =>
    request<AdminOrder>(`/api/admin/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, note }),
      auth: true,
    }),

  retryOrderNotification: (id: string) =>
    request<{ sent: boolean; error: string | null }>(
      `/api/admin/orders/${id}/retry-notification`,
      {
        method: 'POST',
        auth: true,
      }
    ),

  // Settings & Notification logs
  getSettings: () =>
    request<AdminSettingsResponse>('/api/admin/settings', {
      auth: true,
    }),

  updateSettings: (body: Partial<StoreSettings>) =>
    request<StoreSettings>('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(body),
      auth: true,
    }),

  retryNotificationLog: (logId: string) =>
    request<{ sent: boolean; error: string | null }>(
      `/api/admin/notifications/${logId}/retry`,
      {
        method: 'POST',
        auth: true,
      }
    ),
};
