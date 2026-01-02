import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-modal-demo',
  imports: [CommonModule, FormsModule],
  templateUrl: './modal-demo.html',
  styleUrl: './modal-demo.css',
})
export class ModalDemo {
  // Modal states
  showBasicModal = false;
  showFormModal = false;
  showConfirmModal = false;
  showLargeModal = false;
  showScrollModal = false;

  // Form data
  formName = '';
  formEmail = '';
  formMessage = '';

  openBasicModal(): void {
    this.showBasicModal = true;
  }

  closeBasicModal(): void {
    this.showBasicModal = false;
  }

  openFormModal(): void {
    this.formName = '';
    this.formEmail = '';
    this.formMessage = '';
    this.showFormModal = true;
  }

  closeFormModal(): void {
    this.showFormModal = false;
  }

  submitForm(): void {
    console.log('Form submitted:', {
      name: this.formName,
      email: this.formEmail,
      message: this.formMessage
    });
    alert('Form submitted successfully!');
    this.closeFormModal();
  }

  openConfirmModal(): void {
    this.showConfirmModal = true;
  }

  closeConfirmModal(): void {
    this.showConfirmModal = false;
  }

  confirmAction(): void {
    alert('Action confirmed!');
    this.closeConfirmModal();
  }

  openLargeModal(): void {
    this.showLargeModal = true;
  }

  closeLargeModal(): void {
    this.showLargeModal = false;
  }

  openScrollModal(): void {
    this.showScrollModal = true;
  }

  closeScrollModal(): void {
    this.showScrollModal = false;
  }
}
