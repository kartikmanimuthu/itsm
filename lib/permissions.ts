import { Role } from "@/app/generated/prisma";

export type Permission =
  | "tickets:read"
  | "tickets:create"
  | "tickets:update"
  | "tickets:delete"
  | "tickets:assign"
  | "tickets:merge"
  | "problems:read"
  | "problems:create"
  | "problems:update"
  | "problems:delete"
  | "changes:read"
  | "changes:create"
  | "changes:update"
  | "changes:approve"
  | "changes:delete"
  | "assets:read"
  | "assets:create"
  | "assets:update"
  | "assets:delete"
  | "assets:import"
  | "kb:read"
  | "kb:create"
  | "kb:update"
  | "kb:delete"
  | "catalog:read"
  | "catalog:manage"
  | "users:read"
  | "users:create"
  | "users:update"
  | "users:delete"
  | "tenants:manage"
  | "settings:read"
  | "settings:update"
  | "reports:read"
  | "notifications:read"
  | "sla:manage"
  | "teams:manage";

const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  MSP_SUPER_ADMIN: [
    "tickets:read", "tickets:create", "tickets:update", "tickets:delete", "tickets:assign", "tickets:merge",
    "problems:read", "problems:create", "problems:update", "problems:delete",
    "changes:read", "changes:create", "changes:update", "changes:approve", "changes:delete",
    "assets:read", "assets:create", "assets:update", "assets:delete", "assets:import",
    "kb:read", "kb:create", "kb:update", "kb:delete",
    "catalog:read", "catalog:manage",
    "users:read", "users:create", "users:update", "users:delete",
    "tenants:manage",
    "settings:read", "settings:update",
    "reports:read", "notifications:read",
    "sla:manage", "teams:manage",
  ],
  IT_ADMIN: [
    "tickets:read", "tickets:create", "tickets:update", "tickets:delete", "tickets:assign", "tickets:merge",
    "problems:read", "problems:create", "problems:update", "problems:delete",
    "changes:read", "changes:create", "changes:update", "changes:approve", "changes:delete",
    "assets:read", "assets:create", "assets:update", "assets:delete", "assets:import",
    "kb:read", "kb:create", "kb:update", "kb:delete",
    "catalog:read", "catalog:manage",
    "users:read", "users:create", "users:update", "users:delete",
    "settings:read", "settings:update",
    "reports:read", "notifications:read",
    "sla:manage", "teams:manage",
  ],
  IT_TECHNICIAN: [
    "tickets:read", "tickets:create", "tickets:update", "tickets:assign",
    "problems:read", "problems:create", "problems:update",
    "changes:read", "changes:create", "changes:update",
    "assets:read", "assets:create", "assets:update",
    "kb:read", "kb:create", "kb:update",
    "catalog:read",
    "users:read",
    "settings:read",
    "reports:read", "notifications:read",
  ],
  CHANGE_MANAGER: [
    "tickets:read",
    "problems:read",
    "changes:read", "changes:create", "changes:update", "changes:approve", "changes:delete",
    "assets:read",
    "kb:read", "kb:create", "kb:update",
    "catalog:read",
    "users:read",
    "settings:read",
    "reports:read", "notifications:read",
  ],
  PROBLEM_MANAGER: [
    "tickets:read",
    "problems:read", "problems:create", "problems:update", "problems:delete",
    "changes:read",
    "assets:read",
    "kb:read", "kb:create", "kb:update",
    "catalog:read",
    "users:read",
    "settings:read",
    "reports:read", "notifications:read",
  ],
  END_USER: [
    "tickets:read", "tickets:create",
    "kb:read",
    "catalog:read",
    "notifications:read",
  ],
};

export function hasPermission(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function getPermissions(role: Role): Permission[] {
  return ROLE_PERMISSIONS[role] ?? [];
}

export function requirePermission(role: Role, permission: Permission): void {
  if (!hasPermission(role, permission)) {
    throw new Error(`Forbidden: role ${role} lacks permission ${permission}`);
  }
}
