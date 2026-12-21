export type UserRole = 'admin' | 'technician' | 'sales';

export interface UserRoleConfig {
  id: UserRole;
  name: string;
  badgeBg: string;
  badgeColor: string;
}

export const USER_ROLES: Record<UserRole, UserRoleConfig> = {
  admin: { id: 'admin', name: '👨‍💼 Администратор', badgeBg: '#dbeafe', badgeColor: '#1e40af' },
  technician: { id: 'technician', name: '👷 Теренен техник', badgeBg: '#fef3c7', badgeColor: '#92400e' },
  sales: { id: 'sales', name: '💼 Търговски представител', badgeBg: '#dcfce7', badgeColor: '#166534' }
};
