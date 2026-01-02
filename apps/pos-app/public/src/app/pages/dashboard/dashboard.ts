import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-dashboard',
  imports: [CommonModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard {
  stats = [
    { title: 'Total Users', value: 1234, icon: 'bi-people', color: 'primary' },
    { title: 'User Groups', value: 8, icon: 'bi-people-fill', color: 'success' },
    { title: 'Menu Items', value: 25, icon: 'bi-list', color: 'info' },
    { title: 'Active Sessions', value: 42, icon: 'bi-activity', color: 'warning' }
  ];

  recentUsers = [
    { name: 'John Smith', role: 'Administrator', avatar: 'assets/images/profile/profile-portrait-1.jpg', status: 'online' },
    { name: 'Sarah Johnson', role: 'Manager', avatar: 'assets/images/profile/profile-portrait-2.jpg', status: 'online' },
    { name: 'Mike Wilson', role: 'Editor', avatar: 'assets/images/profile/profile-portrait-3.jpg', status: 'away' },
    { name: 'Emily Brown', role: 'Viewer', avatar: 'assets/images/profile/profile-portrait-4.jpg', status: 'offline' },
    { name: 'David Lee', role: 'Manager', avatar: 'assets/images/profile/profile-portrait-5.jpg', status: 'online' }
  ];
}
