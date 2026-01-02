import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { UserGroup } from '../models';

@Injectable({
  providedIn: 'root'
})
export class UserGroupService {
  private mockUserGroups: UserGroup[] = [
    {
      id: 1,
      name: 'Administrators',
      description: 'Full system access',
      menuItemIds: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
      isActive: true
    },
    {
      id: 2,
      name: 'Managers',
      description: 'Management level access',
      menuItemIds: [1, 2, 3, 8, 10, 11, 12, 13, 14],
      isActive: true
    },
    {
      id: 3,
      name: 'Users',
      description: 'Standard user access',
      menuItemIds: [1, 8, 10, 11, 12, 13, 14],
      isActive: true
    }
  ];

  getAllUserGroups(): Observable<UserGroup[]> {
    return of(this.mockUserGroups);
  }

  getUserGroupById(id: number): Observable<UserGroup | undefined> {
    return of(this.mockUserGroups.find(g => g.id === id));
  }

  createUserGroup(group: Partial<UserGroup>): Observable<UserGroup> {
    const newGroup: UserGroup = {
      id: this.mockUserGroups.length + 1,
      name: group.name || '',
      description: group.description,
      menuItemIds: group.menuItemIds || [],
      isActive: group.isActive ?? true,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.mockUserGroups.push(newGroup);
    return of(newGroup);
  }

  updateUserGroup(id: number, group: Partial<UserGroup>): Observable<UserGroup> {
    const index = this.mockUserGroups.findIndex(g => g.id === id);
    if (index !== -1) {
      this.mockUserGroups[index] = {
        ...this.mockUserGroups[index],
        ...group,
        updatedAt: new Date()
      };
      return of(this.mockUserGroups[index]);
    }
    throw new Error('User group not found');
  }

  deleteUserGroup(id: number): Observable<boolean> {
    const index = this.mockUserGroups.findIndex(g => g.id === id);
    if (index !== -1) {
      this.mockUserGroups.splice(index, 1);
      return of(true);
    }
    return of(false);
  }

  assignMenuToGroup(groupId: number, menuItemIds: number[]): Observable<UserGroup> {
    return this.updateUserGroup(groupId, { menuItemIds });
  }
}
