import type { User } from '../contexts/AuthContext';

// Permissões de alto nível usadas na aplicação
export type Permission =
  | 'admin:access'
  | 'offers:view_all'
  | 'offers:view_assigned'
  | 'offers:manage_assignments';

// Mapa padrão de permissões por papel
const ROLE_PERMISSIONS: Record<NonNullable<User>['role'], Permission[]> = {
  admin: ['admin:access', 'offers:view_all', 'offers:manage_assignments'],
  user: ['offers:view_assigned'],
};

export const permissionsService = {
  hasPermission(user: User | null | undefined, perm: Permission): boolean {
    if (!user) return false;
    // Admin tem acesso total
    if (user.role === 'admin') return true;
    const allowed = ROLE_PERMISSIONS[user.role] || [];
    return allowed.includes(perm);
  },
};

export const canViewOffer = (
  user: User | null | undefined,
  offerId: string,
  assignments: Record<string, string[]>
): boolean => {
  if (!user) return false;
  if (user.role === 'admin') return true;
  const list = assignments[user.id] || [];
  return list.includes(offerId);
};