import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule, ActivatedRoute } from '@angular/router';
import {
  ReactiveFormsModule,
  FormBuilder,
  FormGroup,
  Validators,
} from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { Store, Select } from '@ngxs/store';
import { AuthState } from '../../store/auth/auth.state';
import { LoginUser } from '../../store/auth/auth.actions';
import { NotificationService } from '../../core/services/notification.service';
import { Observable } from 'rxjs';
import { NavigationService } from '../../core/services/navigation.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
})
export class LoginComponent {
  loginForm: FormGroup;
  showPassword = false;
  isSubmitting = false;
  returnUrl: string = '';

  constructor(
    private router: Router,
    private toastr: ToastrService,
    private store: Store,
    private fb: FormBuilder,
    private notificationService: NotificationService,
    private route: ActivatedRoute,
    private navigationService:NavigationService
  ) {
    this.loginForm = this.fb.group({
      EID: ['', [Validators.required, Validators.minLength(6)]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      rememberMe: [false],
    });

    // Get return URL from route parameters or default to dashboard
    this.returnUrl =
      this.route.snapshot.queryParams['returnUrl'] || '/dashboard';
  }

  // Getter methods for easy access to form controls
  get EID() {
    return this.loginForm.get('EID');
  }
  get password() {
    return this.loginForm.get('password');
  }

  togglePassword() {
    this.showPassword = !this.showPassword;
  }

  onLogin() {
    if (this.loginForm.valid) {
      this.isSubmitting = true;
      const { EID, password } = this.loginForm.value;

      this.store.dispatch(new LoginUser(EID, password)).subscribe({
        next: (result) => {
          this.isSubmitting = false;

          // Get user from state
          const user = this.store.selectSnapshot(AuthState.user);

          if (user) {
            // Start notification subscription after successful login
            this.notificationService.connectAfterLogin();

            this.toastr.success(
              `Welcome ${user.fullName}`,
              'Login Successful',
              {
                positionClass: 'toast-top-center',
                timeOut: 3000,
              },
            );

            this.navigationService.navigateToDefaultPage(user, this.returnUrl);
          }
        },
        error: (error) => {
          this.isSubmitting = false;
          console.error('Login failed', error);

          let errorMessage = 'Invalid credentials';
          if (error?.error?.message) {
            errorMessage = error.error.message;
          } else if (error?.message) {
            errorMessage = error.message;
          }

          this.toastr.error('Invalid Credentials', 'Login Failed', {
            positionClass: 'toast-top-center',
            timeOut: 5000,
          });
        },
      });
    } else {
      this.markFormGroupTouched();
    }
  }

  private markFormGroupTouched() {
    Object.keys(this.loginForm.controls).forEach((key) => {
      const control = this.loginForm.get(key);
      control?.markAsTouched();
    });
  }

  // Helper method to check if field has error
  hasError(fieldName: string, errorType: string): boolean {
    const field = this.loginForm.get(fieldName);
    return !!(
      field &&
      field.hasError(errorType) &&
      (field.dirty || field.touched)
    );
  }

  // Helper method to get error message
  getErrorMessage(fieldName: string): string {
    const field = this.loginForm.get(fieldName);
    if (field && field.errors && (field.dirty || field.touched)) {
      if (field.errors['required']) {
        return `${fieldName.toUpperCase()} is required`;
      }
      if (field.errors['minlength']) {
        return `${fieldName.toUpperCase()} must be at least ${field.errors['minlength'].requiredLength} characters`;
      }
    }
    return '';
  }
}
