import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-settings',
  imports: [CommonModule, FormsModule],
  templateUrl: './settings.html',
  styleUrl: './settings.css',
})
export class Settings {
  // General Settings
  siteName = 'Admin Panel';
  siteDescription = 'Modern Angular Admin Theme';
  maintenanceMode = false;
  allowRegistration = true;
  
  // Email Settings
  emailHost = 'smtp.example.com';
  emailPort = 587;
  emailUsername = 'admin@example.com';
  emailEncryption = 'tls';
  
  // Security Settings
  sessionTimeout = 30;
  maxLoginAttempts = 5;
  passwordMinLength = 8;
  twoFactorAuth = false;
  
  // Notification Settings
  emailNotifications = true;
  pushNotifications = false;
  smsNotifications = false;
  
  saveMessage = '';

  saveGeneralSettings(): void {
    this.showSuccess('General settings saved successfully!');
  }

  saveEmailSettings(): void {
    this.showSuccess('Email settings saved successfully!');
  }

  saveSecuritySettings(): void {
    this.showSuccess('Security settings saved successfully!');
  }

  saveNotificationSettings(): void {
    this.showSuccess('Notification settings saved successfully!');
  }

  testEmailConnection(): void {
    alert('Testing email connection...');
  }

  clearCache(): void {
    if (confirm('Are you sure you want to clear the cache?')) {
      this.showSuccess('Cache cleared successfully!');
    }
  }

  showSuccess(message: string): void {
    this.saveMessage = message;
    setTimeout(() => {
      this.saveMessage = '';
    }, 3000);
  }
}
