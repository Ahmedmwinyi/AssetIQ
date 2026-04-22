import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient, unwrapItem, unwrapList } from '@/lib/apiClient';
import {
  Asset,
  AssetCategory,
  Department,
  Location,
  Custodian,
  User,
  AuditLog,
  DashboardStats,
  DepreciationScheduleRow,
  SystemSettings,
  DepreciationSettings,
} from '@/types';

// =====================================================================
// Dashboard
// =====================================================================
export function useDashboardStats(departmentId?: string) {
  return useQuery<DashboardStats>({
    queryKey: ['dashboard-stats', departmentId],
    queryFn: async () => {
      const res = await apiClient.get('/dashboard/stats', {
        params: departmentId ? { departmentId } : undefined,
      });
      return unwrapItem<DashboardStats>(res.data);
    },
  });
}

export function useDashboardSummary() {
  return useQuery({
    queryKey: ['dashboard-summary'],
    queryFn: async () => {
      const res = await apiClient.get('/dashboard/summary');
      return unwrapItem(res.data);
    },
  });
}

// =====================================================================
// Assets
// =====================================================================
export function useAssets(params?: Record<string, string | number>) {
  return useQuery<Asset[]>({
    queryKey: ['assets', params],
    queryFn: async () => {
      const res = await apiClient.get('/assets', {
        params: { page: 0, size: 20, ...(params || {}) },
      });
      return unwrapList<Asset>(res.data);
    },
  });
}

export function useAsset(id: string | undefined) {
  return useQuery<Asset>({
    queryKey: ['asset', id],
    queryFn: async () => {
      const res = await apiClient.get(`/assets/${id}`);
      return unwrapItem<Asset>(res.data);
    },
    enabled: !!id,
  });
}

export function useCreateAsset() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: Record<string, unknown>) => {
      const res = await apiClient.post('/assets', data);
      return { data: unwrapItem<Asset>(res.data) };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assets'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
    },
  });
}

export function useUpdateAsset() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Record<string, unknown> }) => {
      const res = await apiClient.put(`/assets/${id}`, data);
      return { data: unwrapItem<Asset>(res.data) };
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ['assets'] });
      queryClient.invalidateQueries({ queryKey: ['asset', vars.id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
    },
  });
}

export function useDisposeAsset() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data?: Record<string, unknown> }) => {
      const res = await apiClient.patch(`/assets/${id}/dispose`, data || {});
      return { data: unwrapItem<Asset>(res.data) };
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ['assets'] });
      queryClient.invalidateQueries({ queryKey: ['asset', vars.id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
    },
  });
}

export function useDeleteAsset() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/assets/${id}`);
      return { success: true };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assets'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
    },
  });
}

// =====================================================================
// Reference data — Categories
// =====================================================================
export function useCategories() {
  return useQuery<AssetCategory[]>({
    queryKey: ['categories'],
    queryFn: async () => {
      const res = await apiClient.get('/reference/categories');
      return unwrapList<AssetCategory>(res.data);
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useCreateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: Record<string, unknown>) => {
      const res = await apiClient.post('/reference/categories', data);
      return { data: unwrapItem<AssetCategory>(res.data) };
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['categories'] }),
  });
}

// =====================================================================
// Reference data — Departments
// =====================================================================
export function useDepartments() {
  return useQuery<Department[]>({
    queryKey: ['departments'],
    queryFn: async () => {
      const res = await apiClient.get('/reference/departments');
      return unwrapList<Department>(res.data);
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useCreateDepartment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: Record<string, unknown>) => {
      const res = await apiClient.post('/reference/departments', data);
      return { data: unwrapItem<Department>(res.data) };
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['departments'] }),
  });
}

// =====================================================================
// Reference data — Locations
// =====================================================================
export function useLocations() {
  return useQuery<Location[]>({
    queryKey: ['locations'],
    queryFn: async () => {
      const res = await apiClient.get('/reference/locations');
      return unwrapList<Location>(res.data);
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useCreateLocation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: Record<string, unknown>) => {
      const res = await apiClient.post('/reference/locations', data);
      return { data: unwrapItem<Location>(res.data) };
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['locations'] }),
  });
}

// =====================================================================
// Reference data — Custodians
// =====================================================================
export function useCustodians(departmentId?: string) {
  return useQuery<Custodian[]>({
    queryKey: ['custodians', departmentId],
    queryFn: async () => {
      const url = departmentId
        ? `/reference/custodians/department/${departmentId}`
        : '/reference/custodians';
      const res = await apiClient.get(url);
      return unwrapList<Custodian>(res.data);
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useCreateCustodian() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: Record<string, unknown>) => {
      const res = await apiClient.post('/reference/custodians', data);
      return { data: unwrapItem<Custodian>(res.data) };
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['custodians'] }),
  });
}

// =====================================================================
// Depreciation
// =====================================================================
export function useDepreciationSchedule(assetId: string | undefined) {
  return useQuery<DepreciationScheduleRow[]>({
    queryKey: ['depreciation-schedule', assetId],
    queryFn: async () => {
      const res = await apiClient.get(`/depreciation/schedule/${assetId}`);
      return unwrapList<DepreciationScheduleRow>(res.data);
    },
    enabled: !!assetId,
  });
}

export function useNetBookValue(assetId: string | undefined) {
  return useQuery<number>({
    queryKey: ['nbv', assetId],
    queryFn: async () => {
      const res = await apiClient.get(`/depreciation/nbv/${assetId}`);
      return unwrapItem<number>(res.data);
    },
    enabled: !!assetId,
  });
}

export function useAccumulatedDepreciation(assetId: string | undefined) {
  return useQuery<number>({
    queryKey: ['accumulated-depreciation', assetId],
    queryFn: async () => {
      const res = await apiClient.get(`/depreciation/accumulated/${assetId}`);
      return unwrapItem<number>(res.data);
    },
    enabled: !!assetId,
  });
}

// =====================================================================
// Reports — return Blob for download
// =====================================================================
async function downloadBlob(url: string, filename: string) {
  const res = await apiClient.get(url, { responseType: 'blob' });
  const blob = new Blob([res.data]);
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(link.href);
}

export const reportsApi = {
  downloadAssetRegisterPdf: () =>
    downloadBlob('/reports/asset-register/pdf', 'asset-register.pdf'),
  downloadAssetRegisterCsv: () =>
    downloadBlob('/reports/asset-register/csv', 'asset-register.csv'),
  downloadDepreciationSchedulePdf: (assetId: string) =>
    downloadBlob(
      `/reports/depreciation-schedule/${assetId}/pdf`,
      `depreciation-schedule-${assetId}.pdf`
    ),
  downloadValuationReportPdf: () =>
    downloadBlob('/reports/valuation/pdf', 'valuation-report.pdf'),
};

// =====================================================================
// Users (Admin)
// =====================================================================
export function useUsers() {
  return useQuery<User[]>({
    queryKey: ['users'],
    queryFn: async () => {
      const res = await apiClient.get('/users', { params: { page: 0, size: 100 } });
      return unwrapList<User>(res.data);
    },
  });
}

export function useUser(userId: string | undefined) {
  return useQuery<User>({
    queryKey: ['user', userId],
    queryFn: async () => {
      const res = await apiClient.get(`/users/${userId}`);
      return unwrapItem<User>(res.data);
    },
    enabled: !!userId,
  });
}

export function useCreateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: Record<string, unknown>) => {
      const res = await apiClient.post('/users', data);
      return { data: unwrapItem<User>(res.data) };
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['users'] }),
  });
}

export function useUpdateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Record<string, unknown> }) => {
      const res = await apiClient.put(`/users/${id}`, data);
      return { data: unwrapItem<User>(res.data) };
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.invalidateQueries({ queryKey: ['user', vars.id] });
    },
  });
}

export function useChangeUserPassword() {
  return useMutation({
    mutationFn: async ({
      id,
      currentPassword,
      newPassword,
    }: {
      id: string;
      currentPassword: string;
      newPassword: string;
    }) => {
      const res = await apiClient.patch(`/users/${id}/change-password`, {
        currentPassword,
        newPassword,
      });
      return res.data;
    },
  });
}

export function useDeleteUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/users/${id}`);
      return { success: true };
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['users'] }),
  });
}

// =====================================================================
// Audit logs
// =====================================================================
export function useAuditLogs() {
  return useQuery<AuditLog[]>({
    queryKey: ['audit-logs'],
    queryFn: async () => {
      const res = await apiClient.get('/audit-logs', { params: { page: 0, size: 100 } });
      console.log('Raw audit logs response:', res.data);
      const unwrapped = unwrapList<AuditLog>(res.data);
      console.log('Unwrapped audit logs:', unwrapped);
      return unwrapped;
    },
  });
}

export function useAssetAuditLogs(assetId: string | undefined) {
  return useQuery<AuditLog[]>({
    queryKey: ['audit-logs', 'entity', assetId],
    queryFn: async () => {
      const res = await apiClient.get(`/audit-logs/entity/${assetId}`);
      return unwrapList<AuditLog>(res.data);
    },
    enabled: !!assetId,
  });
}

export function useUserAuditLogs(userId: string | undefined) {
  return useQuery<AuditLog[]>({
    queryKey: ['audit-logs', 'user', userId],
    queryFn: async () => {
      const res = await apiClient.get(`/audit-logs/user/${userId}`);
      return unwrapList<AuditLog>(res.data);
    },
    enabled: !!userId,
  });
}

// =====================================================================
// Depreciation Settings - ADD THIS SECTION
// =====================================================================
export function useDepreciationSettings() {
  return useQuery<DepreciationSettings>({
    queryKey: ['depreciation-settings'],
    queryFn: async () => {
      const res = await apiClient.get('/settings/depreciation');
      return unwrapItem<DepreciationSettings>(res.data);
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

export function useUpdateDepreciationSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: Record<string, unknown>) => {
      const res = await apiClient.put('/settings/depreciation', data);
      return { data: unwrapItem<DepreciationSettings>(res.data) };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['depreciation-settings'] });
    },
  });
}

// =====================================================================
// System Settings
// =====================================================================

export function useSystemSettings() {
  return useQuery<SystemSettings>({
    queryKey: ['settings', 'system'],
    queryFn: async () => {
      const res = await apiClient.get('/settings/system');
      return unwrapItem<SystemSettings>(res.data);
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useUpdateSystemSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: SystemSettings) => {
      const res = await apiClient.put('/settings/system', data);
      return unwrapItem<SystemSettings>(res.data);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['settings', 'system'] }),
  });
}

export function useInitializeSystemSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: SystemSettings) => {
      const res = await apiClient.post('/settings/system/initialize', data);
      return unwrapItem<SystemSettings>(res.data);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['settings', 'system'] }),
  });
}