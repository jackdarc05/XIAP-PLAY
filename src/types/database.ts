export type UserRole = "customer" | "operator" | "admin";

export type RoomCategory = "Regular Room" | "VIP Room" | "Simulator Room";

export type RoomStatus = "available" | "maintenance" | "inactive";

export type BookingStatus =
  | "Pending Payment"
  | "Paid"
  | "Waiting Approval"
  | "Confirmed"
  | "In Progress"
  | "Completed"
  | "Rejected"
  | "Cancelled"
  | "Expired";

export type PaymentTransactionStatus =
  | "pending"
  | "settlement"
  | "capture"
  | "deny"
  | "cancel"
  | "expire"
  | "failure";

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  avatar_url: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface RoomFacility {
  id: string;
  room_id: string;
  name: string;
  icon: string;
  description: string;
}

export interface Room {
  id: string;
  name: string;
  slug: string;
  category: RoomCategory;
  description: string;
  price_per_hour: number;
  capacity: number;
  console_type: string;
  tv_spec: string;
  image_url: string;
  gallery_urls: string[];
  status: RoomStatus;
  is_featured: boolean;
  created_at: string;
  updated_at: string;
  room_facilities?: RoomFacility[];
}

export interface Game {
  id: string;
  title: string;
  genre: string;
  platform: "PS5" | "PS4" | "PSVR2";
  max_players: number;
  cover_url: string;
  is_available: boolean;
  created_at: string;
}

export interface Booking {
  id: string;
  booking_code: string;
  user_id: string;
  room_id: string;
  booking_date: string;
  start_hour: number;
  duration_hours: number;
  start_at: string;
  end_at: string;
  price_per_hour_snapshot: number;
  total_price: number;
  status: BookingStatus;
  payment_deadline: string;
  notes: string;
  rejection_reason: string;
  approved_by: string | null;
  created_at: string;
  updated_at: string;
  rooms?: Pick<Room, "id" | "name" | "category" | "image_url" | "console_type" | "price_per_hour">;
  profiles?: Pick<Profile, "id" | "full_name" | "email" | "phone">;
  payments?: Payment[];
}

export interface Payment {
  id: string;
  booking_id: string;
  user_id: string;
  order_id: string;
  amount: number;
  snap_token: string;
  snap_redirect_url: string;
  payment_type: string;
  transaction_id: string;
  transaction_status: PaymentTransactionStatus;
  fraud_status: string;
  raw_notification?: Record<string, unknown>;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
  bookings?: Pick<Booking, "id" | "booking_code" | "booking_date" | "start_hour" | "duration_hours" | "status" | "total_price"> & {
    rooms?: Pick<Room, "name" | "category">;
  };
  profiles?: Pick<Profile, "full_name" | "email">;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: "booking" | "payment" | "approval" | "system";
  related_booking_id: string | null;
  is_read: boolean;
  created_at: string;
}

export interface Review {
  id: string;
  user_id: string;
  room_id: string;
  booking_id: string;
  rating: number;
  comment: string;
  created_at: string;
  profiles?: Pick<Profile, "full_name" | "avatar_url">;
  rooms?: Pick<Room, "name">;
}

export interface MemberStats {
  totalBookings: number;
  activeBookings: number;
  completedBookings: number;
  cancelledOrExpiredBookings: number;
  totalHoursPlayed: number;
  totalSpent: number;
  totalReviews: number;
  lastBookingDate: string | null;
  lastBookingStatus: BookingStatus | null;
  lastRoomName: string | null;
  favoriteRoom: string | null;
}

export interface EnrichedProfile extends Profile {
  member_stats?: MemberStats;
}

export interface MemberDetailPayload {
  profile: Profile;
  bookings: Booking[];
  payments: Payment[];
  reviews: Review[];
  notifications: Notification[];
  stats: MemberStats;
}

export interface AppSettingsMap {
  booking_rules: {
    open_hour: number;
    close_hour: number;
    payment_timeout_minutes: number;
    max_duration_hours: number;
  };
  lounge_info: {
    brand_name: string;
    tagline: string;
    address: string;
    phone: string;
    email: string;
    maintenance_mode: boolean;
  };
}
