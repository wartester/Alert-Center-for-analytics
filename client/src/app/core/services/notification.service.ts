import { Injectable, OnDestroy } from '@angular/core';
import {
  BehaviorSubject,
  Observable,
  SubscriptionLike,
  Subject,
} from 'rxjs';
import { environment } from '../../../environments/environment';
import { Store } from '@ngxs/store';
import { AuthState } from '../../store/auth/auth.state';
import { takeUntil, map } from 'rxjs/operators';
import { Notification } from '../models';
import { EventSourceService } from './generic/eventsource.service';

@Injectable({
  providedIn: 'root',
})
export class NotificationService implements OnDestroy {
  private eventSourceSubscription?: SubscriptionLike;
  private sseUrl = environment.sseUrl;
  private isConnected = false;
  private destroy$ = new Subject<void>();

  private notificationsSubject = new BehaviorSubject<Notification[]>([]);
  private connectionStatusSubject = new BehaviorSubject<boolean>(false);

  constructor(
    private eventSourceService: EventSourceService,
    private store: Store,
  ) {
    // Check if user is already authenticated on service initialization
    this.checkAndAutoConnect();

    // Also listen for authentication state changes
    this.store
      .select(AuthState.isAuthenticated)
      .pipe(takeUntil(this.destroy$))
      .subscribe((isAuthenticated) => {
        if (isAuthenticated && !this.isConnected) {
          console.log('User authenticated, connecting to notifications...');
          this.connectToNotificationStream();
        } else if (!isAuthenticated && this.isConnected) {
          console.log(
            'User no longer authenticated, disconnecting notifications...',
          );
          this.disconnect();
        }
      });
  }

  private checkAndAutoConnect(): void {
    // Check if user is authenticated from persisted state
    const isAuthenticated = this.store.selectSnapshot(
      AuthState.isAuthenticated,
    );
    if (isAuthenticated && !this.isConnected) {
      console.log(
        'User is already authenticated, auto-connecting to notifications...',
      );
      this.connectToNotificationStream();
    }
  }

  // Public method to start notification connection after login
  public connectAfterLogin(): void {
    if (!this.isConnected) {
      this.connectToNotificationStream();
    }
  }

  // Enhanced disconnect method to handle session expiry
  disconnect(): void {
    if (this.eventSourceSubscription) {
      this.eventSourceSubscription.unsubscribe();
      this.eventSourceSubscription = undefined;
    }
    this.eventSourceService.close();
    this.isConnected = false;
    this.connectionStatusSubject.next(false);
    this.clearAllNotifications();
    console.log('Notification service disconnected and cleared');
  }

  private connectToNotificationStream(): void {
    // Prevent multiple connections
    if (this.isConnected || this.eventSourceSubscription) {
      return;
    }

    const options: EventSourceInit = {
      withCredentials: true,
    };

    this.eventSourceSubscription = this.eventSourceService
      .connectToServerSentEvents(this.sseUrl, options)
      .subscribe({
        next: (event: MessageEvent) => {
          this.handleSSEEvent(event);
        },
        error: (error:any) => {
          console.error('SSE Connection error:', error);
          this.connectionStatusSubject.next(false);
          this.isConnected = false;

          const isAuthenticated = this.store.selectSnapshot(
            AuthState.isAuthenticated,
          );
          if (isAuthenticated) {
            console.log('Attempting to reconnect in 5 seconds...');
            setTimeout(() => {
              if (this.store.selectSnapshot(AuthState.isAuthenticated)) {
                this.connectToNotificationStream();
              }
            }, 5000);
          }
        },
      });

    this.eventSourceService.onConnectionOpen(() => {
      console.log('SSE Connection established');
      this.connectionStatusSubject.next(true);
      this.isConnected = true;
    });

    this.eventSourceService.onConnectionClose(() => {
      console.log('SSE Connection closed');
      this.connectionStatusSubject.next(false);
      this.isConnected = false;
    });
  }

  private handleSSEEvent(event: MessageEvent): void {
    try {
      const data = JSON.parse(event.data);

      console.log('Received SSE event:', data);

      switch (data.type) {
        case 'connected':
          console.log('Connected to notification stream');
          this.connectionStatusSubject.next(true);
          this.isConnected = true;
          break;
        case 'session_expired':
          console.log('Session expired, please reconnect');
          this.connectionStatusSubject.next(false);
          this.isConnected = false;
          break;
        case 'task_update':
          this.handleTaskUpdateNotification(data);
          break;
        default:
          console.log('Unknown SSE event type:', data.type);
          this.handleGenericNotification(data);
      }
    } catch (error) {
      console.error('Error parsing SSE event data:', error);
    }
  }

  private handleTaskUpdateNotification(notificationData: {
    message: string;
    timestamp: Date;
  }): void {
    const newNotification: Notification = {
      id: this.generateId(),
      title: 'Task Update',
      description: notificationData.message,
      message: notificationData.message,
      createdAt: new Date(notificationData.timestamp),
      isRead: false,
      type: 'task_update',
    };

    const currentNotifications = this.notificationsSubject.getValue();
    this.notificationsSubject.next([newNotification, ...currentNotifications]);

    console.log('Added new task notification:', newNotification);
  }

  private handleGenericNotification(notificationData: {
    message: string;
    timestamp: Date;
  }): void {
    const newNotification: Notification = {
      id: this.generateId(),
      title: 'Notification',
      description: notificationData.message,
      message: notificationData.message,
      createdAt: new Date(notificationData.timestamp || new Date()),
      isRead: false,
      type: 'system',
    };

    const currentNotifications = this.notificationsSubject.getValue();
    this.notificationsSubject.next([newNotification, ...currentNotifications]);
  }

  private generateId(): string {
    return Date.now().toString() + Math.random().toString(36).substr(2, 9);
  }

  getNotifications(): Observable<Notification[]> {
    return this.notificationsSubject.asObservable();
  }

  getUnreadCount(): Observable<number> {
    return this.getNotifications().pipe(
      map(notifications => notifications.filter(n => !n.isRead).length)
    );
  }

  clearAllNotifications(): void {
    this.notificationsSubject.next([]);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();

    if (this.eventSourceSubscription) {
      this.eventSourceSubscription.unsubscribe();
    }
    this.eventSourceService.close();
  }
}
