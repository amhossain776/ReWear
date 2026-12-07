export type UserRole = 'user' | 'admin';

export type ProductCondition =
  | 'Brand new'
  | 'Like new'
  | 'Gently used'
  | 'Moderately used'
  | 'Heavily used';

export type AvailabilityStatus = 'available' | 'reserved' | 'sold';
export type OrderStatus = 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';
export type ExchangeStatus = 'pending' | 'accepted' | 'rejected' | 'completed';
export type ComplaintStatus = 'pending' | 'under_review' | 'resolved';

export interface UserProfile {
  user_id: string;
  full_name: string;
  email: string;
  phone_number: string;
  role: UserRole;
  is_suspended: boolean;
  created_at?: string;
}

export interface Category {
  category_id: number;
  category_name: string;
  description?: string;
}

export interface ProductImage {
  image_id?: string;
  product_id?: string;
  image_url: string;
  is_primary: boolean;
}

export interface Product {
  product_id?: string;
  seller_id: string;
  category_id: number;
  title: string;
  brand?: string;
  size?: string;
  color?: string;
  material?: string;
  description: string;
  original_purchase_date?: string;
  original_price: number;
  usage_duration?: string;
  product_condition: ProductCondition;
  damage_disclosure: string;
  selling_price: number;
  availability_status: AvailabilityStatus;
  created_at?: string;
  product_images?: ProductImage[];
  seller?: Pick<UserProfile, 'user_id' | 'full_name' | 'phone_number'>;
  category?: Category;
}

export interface Order {
  order_id?: string;
  buyer_id: string;
  total_amount: number;
  delivery_address: string;
  payment_method: 'Cash on Delivery';
  order_status: OrderStatus;
  cost_breakdown?: string;
  created_at?: string;
  order_items?: Array<{
    order_item_id?: string;
    product_id: string;
    price: number;
    product?: Product;
  }>;
}

export interface ExchangeRequest {
  exchange_id?: string;
  requester_id: string;
  receiver_id: string;
  requested_product_id: string;
  offered_product_id: string;
  status: ExchangeStatus;
  created_at?: string;
  requested_product?: Product;
  offered_product?: Product;
}

export interface ChatMessage {
  message_id?: string;
  sender_id: string;
  receiver_id: string;
  product_id?: string;
  message_text: string;
  sent_at?: string;
}

export interface Complaint {
  complaint_id?: string;
  complainant_id: string;
  reported_user_id?: string;
  reported_product_id?: string;
  subject: string;
  description: string;
  evidence_url?: string;
  status: ComplaintStatus;
  created_at?: string;
}

export interface AppNotification {
  notification_id?: string;
  user_id: string;
  type: 'ORDER' | 'EXCHANGE' | 'COMPLAINT';
  title: string;
  body: string;
  is_read: boolean;
  created_at?: string;
}