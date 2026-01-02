export interface MenuItem {
  id: number;
  title: string;
  path?: string;
  icon?: string;
  parent?: number | null;
  submenu?: MenuItem[];
  order?: number;
}
