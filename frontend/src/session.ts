export interface SessionUser {
  id: number;
  name: string;
  email?: string;
  role: string;
  role_name?: string;
  permissions?: string[];
  employee?: { position?: { title?: string } };
}

declare global {
  interface Window {
    hcmCan?: (permission: string) => boolean;
    userPermissions?: string[];
    apiUrl?: (path: string) => string;
  }
}
