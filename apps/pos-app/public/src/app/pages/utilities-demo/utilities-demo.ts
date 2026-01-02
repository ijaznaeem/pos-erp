import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-utilities-demo',
  imports: [CommonModule, FormsModule],
  templateUrl: './utilities-demo.html',
  styleUrl: './utilities-demo.css',
})
export class UtilitiesDemo {
  // Date formatting
  currentDate = new Date();
  customDate = '2024-12-25';
  formattedDate = '';

  // String utilities
  inputText = 'Hello World';
  capitalizedText = '';
  snakeCaseText = '';
  camelCaseText = '';

  // Number utilities
  inputNumber = 1234.56;
  formattedCurrency = '';
  formattedPercent = '';

  // Array utilities
  sampleArray = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  chunkSize = 3;
  chunkedArray: number[][] = [];

  // Validation
  emailToValidate = '';
  isValidEmail = false;
  phoneToValidate = '';
  isValidPhone = false;

  ngOnInit(): void {
    this.applyUtilities();
  }

  applyUtilities(): void {
    // Date formatting
    this.formattedDate = this.formatDate(this.currentDate);

    // String utilities
    this.capitalizedText = this.capitalize(this.inputText);
    this.snakeCaseText = this.toSnakeCase(this.inputText);
    this.camelCaseText = this.toCamelCase(this.inputText);

    // Number utilities
    this.formattedCurrency = this.formatCurrency(this.inputNumber);
    this.formattedPercent = this.formatPercent(this.inputNumber);

    // Array utilities
    this.chunkedArray = this.chunk(this.sampleArray, this.chunkSize);
  }

  // Date utility functions
  formatDate(date: Date): string {
    const options: Intl.DateTimeFormatOptions = { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    };
    return date.toLocaleDateString('en-US', options);
  }

  getRelativeTime(date: Date): string {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'just now';
    if (diffMins < 60) return `${diffMins} minutes ago`;
    if (diffHours < 24) return `${diffHours} hours ago`;
    if (diffDays < 7) return `${diffDays} days ago`;
    return this.formatDate(date);
  }

  // String utility functions
  capitalize(str: string): string {
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
  }

  toSnakeCase(str: string): string {
    return str.toLowerCase().replace(/\s+/g, '_');
  }

  toCamelCase(str: string): string {
    return str.replace(/(?:^\w|[A-Z]|\b\w)/g, (word, index) => {
      return index === 0 ? word.toLowerCase() : word.toUpperCase();
    }).replace(/\s+/g, '');
  }

  truncate(str: string, length: number): string {
    return str.length > length ? str.substring(0, length) + '...' : str;
  }

  // Number utility functions
  formatCurrency(num: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(num);
  }

  formatPercent(num: number): string {
    return `${num.toFixed(2)}%`;
  }

  formatNumber(num: number): string {
    return new Intl.NumberFormat('en-US').format(num);
  }

  // Array utility functions
  chunk<T>(array: T[], size: number): T[][] {
    const chunks: T[][] = [];
    for (let i = 0; i < array.length; i += size) {
      chunks.push(array.slice(i, i + size));
    }
    return chunks;
  }

  // Validation functions
  validateEmail(): void {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    this.isValidEmail = emailRegex.test(this.emailToValidate);
  }

  validatePhone(): void {
    const phoneRegex = /^\d{10}$/;
    this.isValidPhone = phoneRegex.test(this.phoneToValidate.replace(/\D/g, ''));
  }

  // Storage utilities
  saveToLocalStorage(key: string, value: any): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      alert('Data saved to localStorage!');
    } catch (error) {
      alert('Error saving to localStorage');
    }
  }

  loadFromLocalStorage(key: string): any {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : null;
    } catch (error) {
      return null;
    }
  }

  // Color utilities
  generateRandomColor(): string {
    return '#' + Math.floor(Math.random()*16777215).toString(16);
  }

  hexToRgb(hex: string): string {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result 
      ? `rgb(${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)})`
      : '';
  }
}
