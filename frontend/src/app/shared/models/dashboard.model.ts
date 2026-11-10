
export type OrderStatus =
  | 'Completed'
  | 'Processing'
  | 'Pending'
  | 'Cancelled';

export type InventoryAlertLevel =
  | 'Critical'
  | 'Low Stock';

export interface MonthlySales {
  month: string;
  sales: number;
  orders: number;
}

export interface RecentOrder {
  orderNumber: string;
  customer: string;
  date: string;
  amount: number;
  status: OrderStatus;
}

export interface InventoryAlert {
  name: string;
  sku: string;
  stock: number;
  level: InventoryAlertLevel;
}

export interface DashboardResponse {
  totalProducts: number;
  totalCustomers: number;
  totalOrders: number;
  totalRevenue: number;
  monthlySales: MonthlySales[];
  recentOrders: RecentOrder[];
  inventoryAlerts: InventoryAlert[];
}

export interface DashboardStat {
  title: string;
  value: string;
  description: string;
  icon: string;
  iconClass: string;
  trendClass: string;
}
