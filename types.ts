export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  stock: number;
  imageUrl: string;
  bestSeller: boolean;
  newest: boolean;
  packSize: string;
}

export interface OrderItem {
  productId: string;
  productName: string;
  price: number;
  quantity: number;
  subtotal: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  notes: string;
  items: OrderItem[];
  subtotal: number;
  shippingDiscount: number;
  totalAmount: number;
  status: "Menunggu Pembayaran" | "Menunggu Konfirmasi" | "Diproses" | "Selesai" | "Dibatalkan";
  createdAt: string;
}

export interface Settings {
  storeName: string;
  bannerTitle: string;
  bannerDescription: string;
  primaryColor: string;
  gradientStart: string;
  gradientEnd: string;
  secondaryColor: string;
  footerText: string;
  whatsappNumber: string;
  qrisNmid: string;
  qrisName: string;
  address: string;
  hours: string;
}

export interface DashboardStats {
  todaySales: number;
  todayOrdersCount: number;
  totalPacksSold: number;
  monthlyRevenue: number;
  bestSellers: {
    id: string;
    name: string;
    quantity: number;
    imageUrl: string;
  }[];
  chartData: {
    date: string;
    revenue: number;
  }[];
}
