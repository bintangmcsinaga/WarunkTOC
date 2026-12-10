export type StockStatus = 'available' | 'low_stock' | 'out_of_stock';
export type OrderStatus = 'pending' | 'confirmed' | 'processing' | 'completed' | 'cancelled';
export type NotificationDeliveryStatus = 'pending' | 'sent' | 'failed';
export type StockLogType = 'IN' | 'OUT' | 'SET';

export interface Category {
  id: string;
  name: string;
  description: string;
  sortOrder: number;
  isActive?: boolean;
  productCount?: number;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  image: string;
  categoryId: string;
  categoryName: string;
  price: number;
  stock: number;
  lowStockThreshold: number;
  stockStatus: StockStatus;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface StoreSettings {
  storeName: string;
  tagline: string;
  description: string;
  address: string;
  openingHours: string;
  contactInfo: string;
  isAcceptingOrders: boolean;
  announcement: string;
}

export interface CartItem {
  productId: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
  stock: number;
  categoryName?: string;
}

export interface OrderItem {
  productId?: string;
  productName: string;
  price: number;
  quantity: number;
  subtotal: number;
}

export interface PublicOrder {
  orderNumber: string;
  customerName: string;
  items: OrderItem[];
  totalPrice: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AdminUser {
  id: string;
  username: string;
  role: 'admin';
}

export interface AdminOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  items: OrderItem[];
  totalPrice: number;
  status: OrderStatus;
  notificationStatus: NotificationDeliveryStatus;
  stockRestored: boolean;
  statusHistory?: Array<{
    status: OrderStatus;
    changedBy: string;
    note?: string;
    changedAt: string;
  }>;
  notificationLogs?: Array<{
    id: string;
    eventType: 'order_created' | 'order_cancelled' | 'low_stock';
    channel: 'telegram';
    status: NotificationDeliveryStatus;
    attempts: number;
    lastError: string | null;
    sentAt: string | null;
    createdAt: string;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardData {
  summary: {
    todayOrders: number;
    totalOrders: number;
    pendingOrders: number;
    processingOrders: number;
    completedOrders: number;
    cancelledOrders: number;
    activeProducts: number;
    outOfStockProducts: number;
    lowStockCount: number;
    failedNotifications: number;
  };
  lowStockProducts: Array<{
    id: string;
    name: string;
    categoryName: string;
    stock: number;
    lowStockThreshold: number;
    stockStatus: StockStatus;
  }>;
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    customerName: string;
    itemCount: number;
    totalPrice: number;
    status: OrderStatus;
    notificationStatus: NotificationDeliveryStatus;
    createdAt: string;
  }>;
}

export interface StockLogEntry {
  id: string;
  productId: string;
  productName: string;
  type: StockLogType;
  quantity: number;
  previousStock: number;
  currentStock: number;
  reason: string;
  referenceId: string | null;
  actor: string;
  createdAt: string;
}

export interface AdminSettingsResponse {
  store: StoreSettings;
  integrations: {
    telegramConfigured: boolean;
    imageStorage: 'local' | 'cloudinary';
  };
  recentNotifications: Array<{
    id: string;
    orderId: string | null;
    eventType: 'order_created' | 'order_cancelled' | 'low_stock';
    status: NotificationDeliveryStatus;
    attempts: number;
    lastError: string | null;
    sentAt: string | null;
    createdAt: string;
  }>;
}
