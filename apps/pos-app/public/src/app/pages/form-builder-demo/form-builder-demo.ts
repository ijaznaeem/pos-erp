import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

@Component({
  selector: 'app-form-builder-demo',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './form-builder-demo.html',
  styleUrl: './form-builder-demo.css',
})
export class FormBuilderDemo implements OnInit {
  userForm!: FormGroup;
  formSubmitted = false;
  formData: any = null;

  constructor(private fb: FormBuilder) {}

  ngOnInit(): void {
    this.userForm = this.fb.group({
      firstName: ['', [Validators.required, Validators.minLength(2)]],
      lastName: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.pattern(/^\d{10}$/)]],
      address: [''],
      city: ['', Validators.required],
      state: ['', Validators.required],
      zipCode: ['', [Validators.required, Validators.pattern(/^\d{5}$/)]],
      country: ['USA', Validators.required],
      role: ['user', Validators.required],
      status: [true],
      bio: [''],
      newsletter: [false],
      terms: [false, Validators.requiredTrue]
    });
  }

  onSubmit(): void {
    this.formSubmitted = true;
    if (this.userForm.valid) {
      this.formData = this.userForm.value;
      console.log('Form submitted:', this.formData);
    }
  }

  resetForm(): void {
    this.formSubmitted = false;
    this.formData = null;
    this.userForm.reset({
      country: 'USA',
      role: 'user',
      status: true
    });
  }

  get f() {
    return this.userForm.controls;
  }
}
