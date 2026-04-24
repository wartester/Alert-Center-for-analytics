import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { ClickOutsideDirective } from '../../../directives/click-outside.directive';
import { NotificationService } from '../../../../core/services/notification.service';
import { Subscription, Subject, takeUntil, Observable } from 'rxjs';
import { Store } from '@ngxs/store';
import { AuthState } from '../../../../store/auth/auth.state';
import { LogoutUser } from '../../../../store/auth/auth.actions';
import { User, Notification } from '../../../../core/models';

@Component({
  selector: 'app-nav-bar',
  standalone: true,
  imports: [CommonModule, RouterModule, ClickOutsideDirective],
  templateUrl: './nav-bar.component.html',
  styleUrl: './nav-bar.component.scss',
})
export class NavBarComponent implements OnInit, OnDestroy {
  user$: Observable<User | null>;
  isAuthenticated$: Observable<boolean>;

  user: User | null = null;
  showmodal: boolean = false;
  showNotifications: boolean = false;
  notifications: Notification[] = [];
  private notificationSubscription: Subscription | null = null;
  private unreadCountSubscription: Subscription | null = null;
  unreadCount: number = 0;
  private destroy$ = new Subject<void>();

  constructor(
    private router: Router,
    private notificationService: NotificationService,
    private store: Store,
  ) {
    this.user$ = this.store.select(AuthState.user);
    this.isAuthenticated$ = this.store.select(AuthState.isAuthenticated);
  }

  toggleModal(): void {
    this.showmodal = !this.showmodal;
  }

  toggleNotifications(): void {
    this.showNotifications = !this.showNotifications;

    // If opening notifications panel, check for new ones
    if (this.showNotifications) {
      console.log('Fetching latest notifications');
    }
  }

  ngOnInit(): void {
    // Use store.select instead of @Select decorator for more reliable access
    this.store
      .select(AuthState.user)
      .pipe(takeUntil(this.destroy$))
      .subscribe((user) => {
        this.user = user;
        if (user && user.EID) {
          this.initializeNotifications();
        } else {
          this.cleanupNotificationSubscriptions();
        }
      });
  }
  isCurrentRoute(route: string): boolean {
    if (route === '/' && this.router.url === '/') {
      return true;
    }
    return this.router.url.startsWith(route) && route !== '/';
  }

  private initializeNotifications(): void {
    // Subscribe to notifications only when user is authenticated
    this.notificationSubscription = this.notificationService
      .getNotifications()
      .subscribe((notifications) => {
        this.notifications = notifications;
      });

    // Subscribe to unread count
    this.unreadCountSubscription = this.notificationService
      .getUnreadCount()
      .subscribe((count) => {
        this.unreadCount = count;
      });

    console.log(
      'Notification subscriptions initialized for user:',
      this.user?.EID,
    );
  }

  private cleanupNotificationSubscriptions(): void {
    if (this.notificationSubscription) {
      this.notificationSubscription.unsubscribe();
      this.notificationSubscription = null;
    }

    if (this.unreadCountSubscription) {
      this.unreadCountSubscription.unsubscribe();
      this.unreadCountSubscription = null;
    }

    // Reset notification data
    this.notifications = [];
    this.unreadCount = 0;
  }

  // Public method that can be called after login to start notification subscription
  public startNotificationSubscription(): void {
    if (this.user && this.user.EID && !this.notificationSubscription) {
      this.initializeNotifications();
    }
  }

  ngOnDestroy(): void {
    // Clean up all subscriptions
    this.cleanupNotificationSubscriptions();
    this.destroy$.next();
    this.destroy$.complete();
  }

  logout(): void {
    this.store.dispatch(new LogoutUser()).subscribe({
      next: () => {
        this.cleanupNotificationSubscriptions();
        this.notificationService.disconnect();
        this.user = null;
        this.router.navigate(['/login']);
        console.log('User logged out successfully');
      },
      error: (err) => {
        console.error('Error logging out:', err);
        this.cleanupNotificationSubscriptions();
        this.notificationService.disconnect();
        this.user = null;
        this.router.navigate(['/login']);
      },
    });
  }

  handleNotificationClick(notification: Notification): void {
    console.log('Notification clicked:', notification);
  }

  markAllAsRead(): void {
    //not yet implemented
  }

  getUnreadCount(): number {
    return this.unreadCount;
  }
}
