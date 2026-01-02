export interface User {
  id: number;
  username: string;
  email: string;
  firstName?: string;
  lastName?: string;
  profileImage?: string;
  groupIds: number[];
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}
