export interface UserGroup {
  id: number;
  name: string;
  description?: string;
  menuItemIds: number[];
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}
