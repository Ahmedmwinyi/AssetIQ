/* eslint-disable @typescript-eslint/no-explicit-any */
// ==================== ENUMS & TYPES ====================

export type UserRole = "admin" | "asset_officer" | "accountant" | "hod" | "auditor";

export type DepreciationMethod = "straight_line" | "reducing_balance";

export type AssetStatus = "active" | "disposed" | "fully_depreciated";

// ==================== API RESPONSE WRAPPERS ====================

export interface ApiResponse<T> {
  status: "success" | "error";
  data?: T;
  message: string;
  errors?: ErrorDetail[];
}

export interface ErrorDetail {
  field: string;
  message: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  page: number;
  limit: number;
  total: number;
  pages: number;
}

// ==================== AUTHENTICATION ====================

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  refreshToken?: string;
  user: User;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

// ==================== USER ====================

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  department?: string;
  avatar?: string;
  createdAt: string;
}

export interface CreateUserRequest {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  department?: string;
}

export interface UpdateUserRequest {
  name?: string;
  department?: string;
  role?: UserRole;
  avatar?: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

// ==================== ASSET ====================

export interface Asset {
  id: string;
  name: string;
  category_id: string;
  purchase_cost: number;
  purchaseDate: string;
  usefulLife: number;
  residualValue: number;
  depreciationMethod: DepreciationMethod;
  depreciationRate?: number;
  department_id: string;
  locationId: string;
  custodianId: string;
  status: AssetStatus;
  serial_number?: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateAssetRequest {
  name: string;
  categoryId: string;
  purchaseCost: number;
  purchaseDate: string;
  usefulLife: number;
  residualValue: number;
  depreciationMethod: DepreciationMethod;
  depreciationRate?: number;
  departmentId: string;
  locationId: string;
  custodianId: string;
  serialNumber?: string;
  description?: string;
}

export interface UpdateAssetRequest {
  name?: string;
  locationId?: string;
  custodianId?: string;
  description?: string;
  status?: AssetStatus;
}

export interface DisposeAssetRequest {
  disposedDate: string;
  reason: string;
}

// ==================== REFERENCE DATA ====================

export interface AssetCategory {
  default_depreciation_rate: string;
  default_useful_life: string;
  default_depreciation_method: any;
  id: string;
  name: string;
  defaultDepreciationMethod: DepreciationMethod;
  defaultUsefulLife: number;
  defaultDepreciationRate?: number;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  hodId?: string;
}

export interface Location {
  id: string;
  name: string;
  building?: string;
  floor?: string;
}

export interface Custodian {
  id: string;
  name: string;
  email: string;
  departmentId: string;
}

// ==================== MOVEMENTS ====================

export interface AssetMovement {
  id: string;
  assetId: string;
  fromLocationId?: string;
  toLocationId: string;
  fromCustodianId?: string;
  toCustodianId: string;
  movementDate: string;
}

export interface CreateMovementRequest {
  assetId: string;
  toLocationId: string;
  toCustodianId: string;
  fromLocationId?: string;
  fromCustodianId?: string;
}

// ==================== DEPRECIATION ====================

export interface DepreciationScheduleRow {
  year: number;
  opening: number;
  depreciation: number;
  accumulated: number;
  closing: number;
}

// ==================== AUDIT ====================

export interface AuditLog {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  userId: string;
  userName: string;
  details: string;
  ipAddress?: string;
  timestamp: string;
}

// ==================== REPORTS ====================

export interface Report {
  id: string;
  name: string;
  type: string;
  generatedAt: string;
  generatedBy: string;
}

// ==================== DASHBOARD ====================

export interface DashboardStats {
  totalAssets: number;
  activeAssets: number;
  disposedAssets: number;
  fullyDepreciatedAssets: number;
  total_value: number;
  total_depreciation: number;
  net_book_value: number;
}

// ==================== SYSTEM SETTINGS ====================

export interface SystemSettings {
  id?: string;
  emailNotifications?: boolean;
  auditLogging?: boolean;
  twoFactorAuth?: boolean;
  institutionName?: string;
  institutionCode?: string;
  institutionAddress?: string;
  contactEmail?: string;
  contactPhone?: string;
  timezone?: string;
  dateFormat?: string;
  createdAt?: string;
  updatedAt?: string;
}

// ==================== UTILITY TYPES ====================

export interface FilterOptions {
  page?: number;
  size?: number;
  status?: AssetStatus;
  departmentId?: string;
  categoryId?: string;
}

export interface CreateAssetCategoryRequest {
  name: string;
  defaultDepreciationMethod: DepreciationMethod;
  defaultUsefulLife: number;
  defaultDepreciationRate?: number;
}

export interface CreateDepartmentRequest {
  name: string;
  code: string;
  hodId?: string;
}

export interface CreateLocationRequest {
  name: string;
  building?: string;
  floor?: string;
}

export interface CreateCustodianRequest {
  name: string;
  email: string;
  departmentId: string;
}

export interface SystemSettings {
  id?: string;
  name?: string;
  institutionName?: string;
  institutionCode?: string;
  address?: string;
  emailNotifications?: boolean;
  autoCalculateDepreciation?: boolean;
  auditLogging?: boolean;
  twoFactorAuth?: boolean;
  [key: string]: unknown;
}

export interface DepreciationSettings {
  id?: string;
  name?: string;
  defaultMethod?: string;
  defaultRate?: number;
  fiscalYearStartMonth?: number;
  currency?: string;
  [key: string]: unknown;
}