export type UserRole = 'SOCIETY_ADMIN' | 'OWNER' | 'TENANT' | 'GUARD';

export interface User {
  id: number;
  mobile: string;
  name?: string;
  email?: string;
  role: UserRole;
  flat?: Flat;
  society_id?: number;
  societies?: { id: number; name: string; role: string }[];
  guard_info?: Guard;
}

export interface Society {
  id: number;
  name: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  total_flats: number;
  maintenance_due_day: number;
  total_active_flats?: number;
  wings?: Wing[];
  bank_account?: BankAccount;
}

export interface Wing {
  id: number;
  society_id: number;
  name: string;
  total_floors: number;
}

export interface Flat {
  id: number;
  society_id: number;
  wing_id?: number;
  wing_name?: string;
  flat_number: string;
  floor?: number;
  flat_type?: string;
  area_sqft?: number;
  monthly_maintenance: number;
  status: 'VACANT' | 'OWNER_OCCUPIED' | 'TENANT_OCCUPIED';
  owner_name?: string;
  tenant_name?: string;
}

export interface MaintenanceBill {
  id: number;
  society_id: number;
  flat_id: number;
  flat_number?: string;
  wing_name?: string;
  bill_month: string;
  base_amount: number;
  penalty_amount: number;
  total_amount: number;
  due_date: string;
  status: 'PENDING' | 'PAID' | 'OVERDUE';
  paid_at?: string;
}

export interface Payment {
  id: number;
  receipt_number: string;
  flat_id: number;
  flat_number?: string;
  plan_type: 'MONTHLY' | 'YEARLY';
  period_start: string;
  period_end: string;
  base_amount: number;
  discount_amount: number;
  processing_fee: number;
  total_amount: number;
  payment_method?: string;
  upi_app?: string;
  card_last4?: string;
  status: string;
  created_at: string;
}

export interface VisitorLog {
  id: number;
  society_id: number;
  flat_id: number;
  flat_number?: string;
  visitor_name: string;
  visitor_mobile?: string;
  vehicle_number?: string;
  purpose?: string;
  visit_type: 'GUEST' | 'DELIVERY' | 'VENDOR' | 'CAB' | 'STAFF';
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'INSIDE' | 'EXITED';
  entry_time?: string;
  exit_time?: string;
  created_at: string;
}

export interface Guard {
  id: number;
  user_id: number;
  society_id: number;
  name?: string;
  mobile?: string;
  employee_id?: string;
  shift: 'MORNING' | 'AFTERNOON' | 'NIGHT';
  gate_assigned?: string;
  is_active: number;
}

export interface Feedback {
  id: number;
  society_id: number;
  flat_id?: number;
  flat_number?: string;
  submitted_by: number;
  submitted_by_name?: string;
  category?: string;
  title: string;
  description?: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
  rating?: number;
  created_at: string;
}

export interface Announcement {
  id: number;
  society_id: number;
  title: string;
  content?: string;
  category: 'GENERAL' | 'NOTICE' | 'EVENT' | 'EMERGENCY' | 'MAINTENANCE';
  is_pinned: number;
  published_by_name?: string;
  created_at: string;
}

export interface BankAccount {
  id: number;
  society_id: number;
  account_holder: string;
  account_number_masked?: string;
  ifsc_code: string;
  bank_name?: string;
  account_type: string;
  is_verified: number;
}

export interface DashboardStats {
  role: string;
  // Admin
  total_flats?: number;
  occupied?: number;
  vacant?: number;
  collected?: number;
  pending_bills?: number;
  overdue_bills?: number;
  open_complaints?: number;
  visitors_today?: number;
  pending_visitors?: number;
  monthly_chart?: { month: string; collected: number }[];
  // Owner/Tenant
  flat?: Flat;
  bills?: MaintenanceBill[];
  last_payment?: Payment;
  my_complaints?: Feedback[];
  // Guard
  guard?: Guard;
  pending_count?: number;
  inside_count?: number;
  pending_visitor_list?: VisitorLog[];
  visitors?: VisitorLog[];
}
