import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

interface GroupMenuAssignment {
  groupId: number;
  groupName: string;
  menuIds: number[];
}

interface Menu {
  id: number;
  title: string;
  icon?: string;
  parent?: number;
  children?: Menu[];
}

@Component({
  selector: 'app-menu-assignment',
  imports: [CommonModule, FormsModule],
  templateUrl: './menu-assignment.html',
  styleUrl: './menu-assignment.css',
})
export class MenuAssignment implements OnInit {
  groups = [
    { id: 1, name: 'Administrators' },
    { id: 2, name: 'Managers' },
    { id: 3, name: 'Editors' },
    { id: 4, name: 'Viewers' }
  ];

  menus: Menu[] = [];
  assignments: GroupMenuAssignment[] = [];
  selectedGroupId: number = 1;
  selectedMenuIds: number[] = [];
  saveMessage = '';

  ngOnInit(): void {
    this.loadMenus();
    this.loadAssignments();
  }

  loadMenus(): void {
    this.menus = [
      { id: 1, title: 'Dashboard', icon: 'bi-speedometer2' },
      { id: 2, title: 'Users', icon: 'bi-people' },
      { id: 3, title: 'User Groups', icon: 'bi-people-fill' },
      { id: 4, title: 'Menu Items', icon: 'bi-list' },
      { id: 5, title: 'Menu Assignment', icon: 'bi-diagram-3' },
      { id: 6, title: 'Reports', icon: 'bi-file-earmark-text' },
      { id: 7, title: 'Settings', icon: 'bi-gear', children: [
        { id: 8, title: 'Profile', icon: 'bi-person', parent: 7 },
        { id: 9, title: 'System Settings', icon: 'bi-sliders', parent: 7 }
      ]},
      { id: 10, title: 'Library Demos', icon: 'bi-code-square', children: [
        { id: 11, title: 'Form Builder', icon: 'bi-ui-checks', parent: 10 },
        { id: 12, title: 'Data Table', icon: 'bi-table', parent: 10 },
        { id: 13, title: 'Modal', icon: 'bi-window', parent: 10 },
        { id: 14, title: 'Utilities', icon: 'bi-tools', parent: 10 }
      ]}
    ];
  }

  loadAssignments(): void {
    this.assignments = [
      { groupId: 1, groupName: 'Administrators', menuIds: [1,2,3,4,5,6,7,8,9,10,11,12,13,14] },
      { groupId: 2, groupName: 'Managers', menuIds: [1,2,6,7,8,10,11,12,13,14] },
      { groupId: 3, groupName: 'Editors', menuIds: [1,7,8,10,11,12,13,14] },
      { groupId: 4, groupName: 'Viewers', menuIds: [1,10,11,12,13,14] }
    ];
    
    this.onGroupChange();
  }

  onGroupChange(): void {
    const assignment = this.assignments.find(a => a.groupId === this.selectedGroupId);
    this.selectedMenuIds = assignment ? [...assignment.menuIds] : [];
  }

  toggleMenu(menuId: number): void {
    const index = this.selectedMenuIds.indexOf(menuId);
    if (index > -1) {
      this.selectedMenuIds.splice(index, 1);
    } else {
      this.selectedMenuIds.push(menuId);
    }
  }

  toggleParentMenu(menu: Menu): void {
    if (menu.children) {
      const allChildIds = menu.children.map(c => c.id);
      const allSelected = allChildIds.every(id => this.selectedMenuIds.includes(id));
      
      if (allSelected) {
        // Deselect all
        this.selectedMenuIds = this.selectedMenuIds.filter(id => !allChildIds.includes(id));
        this.toggleMenu(menu.id);
      } else {
        // Select all
        allChildIds.forEach(id => {
          if (!this.selectedMenuIds.includes(id)) {
            this.selectedMenuIds.push(id);
          }
        });
        if (!this.selectedMenuIds.includes(menu.id)) {
          this.selectedMenuIds.push(menu.id);
        }
      }
    } else {
      this.toggleMenu(menu.id);
    }
  }

  isMenuSelected(menuId: number): boolean {
    return this.selectedMenuIds.includes(menuId);
  }

  isParentPartiallySelected(menu: Menu): boolean {
    if (!menu.children) return false;
    const childIds = menu.children.map(c => c.id);
    const selectedCount = childIds.filter(id => this.selectedMenuIds.includes(id)).length;
    return selectedCount > 0 && selectedCount < childIds.length;
  }

  saveAssignment(): void {
    const index = this.assignments.findIndex(a => a.groupId === this.selectedGroupId);
    if (index > -1) {
      this.assignments[index].menuIds = [...this.selectedMenuIds];
    }
    
    this.saveMessage = 'Menu assignment saved successfully!';
    setTimeout(() => {
      this.saveMessage = '';
    }, 3000);
  }

  getGroupMenuCount(groupId: number): number {
    const assignment = this.assignments.find(a => a.groupId === groupId);
    return assignment ? assignment.menuIds.length : 0;
  }

  get selectedGroup() {
    return this.groups.find(g => g.id === this.selectedGroupId);
  }
}
