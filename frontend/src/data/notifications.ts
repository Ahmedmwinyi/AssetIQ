export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'success' | 'error';
  read: boolean;
  createdAt: string;
  link?: string;
}

export const mockNotifications: Notification[] = [
  {
    id: '1',
    title: 'Asset Nearing Full Depreciation',
    message: 'Dell OptiPlex Computer has reached 95% depreciation',
    type: 'warning',
    read: false,
    createdAt: new Date().toISOString(),
    link: '/assets/1',
  },
  {
    id: '2',
    title: 'New Report Generated',
    message: 'January Asset Report has been completed',
    type: 'success',
    read: false,
    createdAt: new Date(Date.now() - 3600000).toISOString(),
    link: '/reports',
  },
  {
    id: '3',
    title: 'New User Added',
    message: 'Juma Bakari has been added as an Accountant',
    type: 'info',
    read: false,
    createdAt: new Date(Date.now() - 7200000).toISOString(),
    link: '/users',
  },
  {
    id: '4',
    title: 'Asset Transferred',
    message: 'HP LaserJet Printer has been transferred to Finance Department',
    type: 'info',
    read: true,
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    link: '/assets/3',
  },
  {
    id: '5',
    title: 'System Issue',
    message: 'Failed to sync asset data',
    type: 'error',
    read: true,
    createdAt: new Date(Date.now() - 172800000).toISOString(),
  },
];
