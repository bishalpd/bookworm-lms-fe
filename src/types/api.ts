export interface APIResponse<T> {
  success: boolean;
  status_code: number;
  message: string;
  data: T | null;
}
export interface RoleResponse {
  id: number;
  name: string;
}
export interface UserResponse {
  id: number;
  name: string;
  username: string;
  email: string;
  role: RoleResponse;
  is_active: boolean;
  is_verified: boolean;
  created_at: string;
}
