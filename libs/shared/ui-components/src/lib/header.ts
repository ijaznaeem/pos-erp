import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService, User } from '@admin-theme/core';

@Component({
  selector: 'lib-header',
  standalone: false,
  templateUrl: './header.html',
  styleUrl: './header.css',
})
export class Header implements OnInit {
  currentUser: User | null = null;
  isMenuOpen = false;

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.authService.currentUser.subscribe(user => {
      this.currentUser = user;
    });
  }

  toggleSidebar(): void {
    document.body.classList.toggle('sidebar-collapsed');
  }

  toggleUserMenu(): void {
    this.isMenuOpen = !this.isMenuOpen;
  }

  navigateToProfile(): void {
    this.isMenuOpen = false;
    this.router.navigate(['/profile']);
  }

  navigateToSettings(): void {
    this.isMenuOpen = false;
    this.router.navigate(['/settings']);
  }

  logout(): void {
    this.isMenuOpen = false;
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}

