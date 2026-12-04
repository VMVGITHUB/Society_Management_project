/**
 * SocietyPro Mobile App - API Client (Updated for Owner/Tenant Fixes)
 * Handles all API communication with proper configuration per environment
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

// Environment configuration
const ENV = Constants.expoConfig?.extra?.env || 'development';

// API Base URLs per environment
const API_CONFIG = {
  development: {
    baseURL: 'http://192.168.1.100:5000', // Change to your local IP
    timeout: 30000,
  },
  staging: {
    baseURL: 'https://api-staging.societypro.yourdomain.com',
    timeout: 15000,
  },
  production: {
    baseURL: 'https://api.societypro.yourdomain.com',
    timeout: 15000,
  },
};

export const BASE_URL = API_CONFIG[ENV]?.baseURL || API_CONFIG.development.baseURL;
export const TIMEOUT = API_CONFIG[ENV]?.timeout || 15000;

// API endpoints
export const ENDPOINTS = {
  // Auth
  sendOTP: '/api/auth/send-otp',
  verifyOTP: '/api/auth/verify-otp',
  me: '/api/auth/me',
  updateProfile: '/api/auth/profile',
  
  // Dashboard
  stats: '/api/dashboard/stats',
  
  // Societies
  societies: '/api/societies',
  society: (id: number) => `/api/societies/${id}`,
  societyWings: (id: number) => `/api/societies/${id}/wings`,
  
  // Flats
  flats: '/api/flats',
  flat: (id: number) => `/api/flats/${id}`,
  owners: '/api/owners',
  tenants: '/api/tenants',
  
  // NEW: Tenant Management
  myTenants: '/api/tenants/my-tenants',
  tenantOwnerInfo: (id: number) => `/api/tenants/${id}/owner-info`,
  extendLease: (id: number) => `/api/tenants/${id}/extend-lease`,
  deactivateTenant: (id: number) => `/api/tenants/${id}/deactivate`,
  expiringLeases: '/api/tenants/expiring-soon',
  
  // Maintenance
  maintenanceBills: '/api/maintenance/bills',
  generateMaintenance: '/api/maintenance/generate',
  payMaintenanceBill: (id: number) => `/api/maintenance/bills/${id}/pay`,
  applyPenalties: '/api/maintenance/apply-penalties',
  
  // NEW: Rent Management
  rentBills: '/api/rent/bills',
  generateRent: '/api/rent/generate',
  payRentBill: (id: number) => `/api/rent/bills/${id}/pay`,
  applyRentPenalties: '/api/rent/apply-penalties',
  
  // Payments
  initiatePayment: '/api/payments/initiate',
  confirmPayment: '/api/payments/confirm',
  paymentHistory: '/api/payments/history',
  
  // Bank
  bankAccount: (sid: number) => `/api/bank/${sid}`,
  addBankAccount: '/api/bank',
  
  // Visitors
  visitors: '/api/visitors',
  approveVisitor: (id: number) => `/api/visitors/${id}/approve`,
  rejectVisitor: (id: number) => `/api/visitors/${id}/reject`,
  exitVisitor: (id: number) => `/api/visitors/${id}/exit`,
  
  // Feedbacks
  feedbacks: '/api/feedbacks',
  assignFeedback: (id: number) => `/api/feedbacks/${id}/assign`,
  resolveFeedback: (id: number) => `/api/feedbacks/${id}/resolve`,
  rateFeedback: (id: number) => `/api/feedbacks/${id}/rate`,
  
  // Announcements
  announcements: '/api/announcements',
  announcement: (id: number) => `/api/announcements/${id}`,
  
  // Guards
  guards: '/api/guards',
  guard: (id: number) => `/api/guards/${id}`,
  
  // Services
  serviceCategories: '/api/services/categories',
  serviceProviders: '/api/services/providers',
  approveProvider: (id: number) => `/api/services/providers/${id}/approve`,
  serviceRequests: '/api/services/requests',
  confirmService: (id: number) => `/api/services/requests/${id}/confirm`,
  rateService: (id: number) => `/api/services/requests/${id}/rate`,
  
  // Expenses
  expenses: '/api/expenses',
  expenseSummary: '/api/expenses/summary',
  expenseCategories: '/api/expenses/categories',
  
  // Plans
  planFeatures: '/api/plans/features',
  societyPlan: (sid: number) => `/api/plans/${sid}`,
  requestPlan: (sid: number) => `/api/plans/${sid}/request`,
  
  // NEW: Admin automation
  checkExpiredLeases: '/api/admin/check-expired-leases',
};

// Token management
let authToken: string | null = null;

export const setAuthToken = async (token: string | null) => {
  authToken = token;
  if (token) {
    await AsyncStorage.setItem('auth_token', token);
  } else {
    await AsyncStorage.removeItem('auth_token');
  }
};

export const getAuthToken = async (): Promise<string | null> => {
  if (!authToken) {
    authToken = await AsyncStorage.getItem('auth_token');
  }
  return authToken;
};

// API Error types
export class APIError extends Error {
  status: number;
  data: any;
  
  constructor(message: string, status: number, data: any) {
    super(message);
    this.name = 'APIError';
    this.status = status;
    this.data = data;
  }
}

// Generic API call function
async function apiCall<T = any>(
  endpoint: string,
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH' = 'GET',
  data?: any,
  requiresAuth: boolean = true
): Promise<T> {
  const url = `${BASE_URL}${endpoint}`;
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };
  
  if (requiresAuth) {
    const token = await getAuthToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }
  
  const config: RequestInit = {
    method,
    headers,
  };
  
  if (data && (method === 'POST' || method === 'PUT' || method === 'PATCH')) {
    config.body = JSON.stringify(data);
  }
  
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), TIMEOUT);
    
    const response = await fetch(url, {
      ...config,
      signal: controller.signal,
    });
    
    clearTimeout(timeoutId);
    
    const responseData = await response.json();
    
    if (!response.ok) {
      throw new APIError(
        responseData.message || 'Request failed',
        response.status,
        responseData
      );
    }
    
    return responseData;
  } catch (error) {
    if (error instanceof APIError) {
      throw error;
    }
    
    if (error.name === 'AbortError') {
      throw new APIError('Request timeout', 408, null);
    }
    
    throw new APIError(
      error.message || 'Network error',
      0,
      null
    );
  }
}

// Exported API methods
export const api = {
  // Generic methods
  get: <T = any>(endpoint: string, params?: any) => {
    const query = params ? '?' + new URLSearchParams(params).toString() : '';
    return apiCall<T>(endpoint + query, 'GET');
  },
  
  post: <T = any>(endpoint: string, data?: any) => 
    apiCall<T>(endpoint, 'POST', data),
  
  put: <T = any>(endpoint: string, data?: any) => 
    apiCall<T>(endpoint, 'PUT', data),
  
  delete: <T = any>(endpoint: string) => 
    apiCall<T>(endpoint, 'DELETE'),
  
  patch: <T = any>(endpoint: string, data?: any) => 
    apiCall<T>(endpoint, 'PATCH', data),
  
  // Auth methods
  sendOTP: (mobile: string) =>
    apiCall(ENDPOINTS.sendOTP, 'POST', { mobile }, false),
  
  verifyOTP: (mobile: string, otp: string) =>
    apiCall(ENDPOINTS.verifyOTP, 'POST', { mobile, otp }, false),
  
  getMe: () => apiCall(ENDPOINTS.me, 'GET'),
  
  updateProfile: (data: any) => 
    apiCall(ENDPOINTS.updateProfile, 'PUT', data),
  
  // NEW: Tenant-specific methods
  getMyTenants: () => apiCall(ENDPOINTS.myTenants, 'GET'),
  
  getTenantOwnerInfo: (tenantId: number) =>
    apiCall(ENDPOINTS.tenantOwnerInfo(tenantId), 'GET'),
  
  extendLease: (tenantId: number, newLeaseEnd: string) =>
    apiCall(ENDPOINTS.extendLease(tenantId), 'PUT', { new_lease_end: newLeaseEnd }),
  
  deactivateTenant: (tenantId: number) =>
    apiCall(ENDPOINTS.deactivateTenant(tenantId), 'PUT'),
  
  getExpiringLeases: (days: number = 30) =>
    apiCall(ENDPOINTS.expiringLeases, 'GET', { days }),
  
  // NEW: Rent management methods
  getRentBills: (params?: any) =>
    apiCall(ENDPOINTS.rentBills, 'GET', params),
  
  generateRentBills: (societyId: number, billMonth: string) =>
    apiCall(ENDPOINTS.generateRent, 'POST', { society_id: societyId, bill_month: billMonth }),
  
  payRentBill: (billId: number, paymentData: any) =>
    apiCall(ENDPOINTS.payRentBill(billId), 'POST', paymentData),
  
  applyRentPenalties: (societyId: number, penaltyPct?: number) =>
    apiCall(ENDPOINTS.applyRentPenalties, 'POST', { society_id: societyId, penalty_pct: penaltyPct }),
  
  // Dashboard
  getStats: (societyId?: number) =>
    apiCall(ENDPOINTS.stats, 'GET', societyId ? { society_id: societyId } : undefined),
  
  // Maintenance (updated to handle new validation)
  getMaintenanceBills: (params?: any) =>
    apiCall(ENDPOINTS.maintenanceBills, 'GET', params),
  
  initiatePayment: (flatId: number, planType: string = 'MONTHLY') =>
    apiCall(ENDPOINTS.initiatePayment, 'POST', { 
      flat_id: flatId, 
      plan_type: planType 
    }),
  
  // Visitors (updated to handle new validation)
  getVisitors: (params?: any) =>
    apiCall(ENDPOINTS.visitors, 'GET', params),
  
  approveVisitor: (visitorId: number) =>
    apiCall(ENDPOINTS.approveVisitor(visitorId), 'PUT'),
  
  rejectVisitor: (visitorId: number) =>
    apiCall(ENDPOINTS.rejectVisitor(visitorId), 'PUT'),
  
  // Feedbacks
  getFeedbacks: (params?: any) =>
    apiCall(ENDPOINTS.feedbacks, 'GET', params),
  
  submitFeedback: (data: any) =>
    apiCall(ENDPOINTS.feedbacks, 'POST', data),
};

// Environment info export for debugging
export const getEnvironmentInfo = () => ({
  env: ENV,
  baseURL: BASE_URL,
  timeout: TIMEOUT,
  platform: Constants.platform,
  appVersion: Constants.expoConfig?.version,
});

export default api;
