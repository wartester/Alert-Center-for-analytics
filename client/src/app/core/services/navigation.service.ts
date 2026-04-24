import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { User } from '../models/user.model';

@Injectable({ providedIn: 'root' })
export class NavigationService {
  constructor(private router: Router) {}

  /**
   * Navigate user to their default page based on role
   */
  navigateToDefaultPage(user: User | null, returnUrl?: string): void {
    if (!user) {
      this.router.navigate(['/login']);
      return;
    }

    if (returnUrl && this.canUserAccessRoute(user.role, returnUrl)) {
      this.router.navigate([returnUrl]);
      return;
    }
    switch (user.role) {
      case 'HR_HEAD':
        this.router.navigate(['/dashboard']);
        break;
      case 'HR_MANAGER':
        this.router.navigate(['/people-actions']);
        break;
      default:
        this.router.navigate(['/login']);
        break;
    }
  }

  /**
   * Check if user can access a specific route
   */
  canUserAccessRoute(role: string, route: string): boolean {
    const routePermissions: { [key: string]: string[] } = {
      '/dashboard': ['HR_HEAD'],
      '/reports': ['HR_HEAD'],
      '/archived-tasks': ['HR_HEAD', 'HR_MANAGER'],
      '/chatbot': ['HR_HEAD', 'HR_MANAGER'],
      '/people-actions': ['HR_HEAD', 'HR_MANAGER'],
    };

    const matchingRoute = Object.keys(routePermissions).find(path => 
      route.startsWith(path)
    );

    if (!matchingRoute) {
      return true; 
    }

    return routePermissions[matchingRoute].includes(role);
  }

  /**
   * Navigate to error page for unauthorized access
   */
  navigateToUnauthorized(userRole: string, requestedUrl: string): void {

    if (userRole === 'HR_MANAGER' && !requestedUrl.startsWith('/people-actions') && 
        !this.canUserAccessRoute(userRole, requestedUrl)) {
      this.router.navigate(['/people-actions']);
      return;
    }

    this.router.navigate(['/error/403']);
  }
}