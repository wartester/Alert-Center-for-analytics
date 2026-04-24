import { Injectable } from '@angular/core';
import {
  CanActivate,
  Router,
  ActivatedRouteSnapshot,
  RouterStateSnapshot,
} from '@angular/router';
import { Store } from '@ngxs/store';
import { AuthState } from '../../store/auth/auth.state';
import { NavigationService } from '../services/navigation.service';
import { Observable, map, take } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class AuthRoleGuard implements CanActivate {
  constructor(
    private router: Router,
    private store: Store,
    private navigationService: NavigationService,
  ) {}

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot,
  ): Observable<boolean> {
    return this.store.select(AuthState.user).pipe(
      take(1),
      map((user) => {
        if (!user) {
          this.router.navigate(['/login'], {
            queryParams: { returnUrl: state.url },
          });
          return false;
        }

        if (this.navigationService.canUserAccessRoute(user.role, state.url)) {
          return true;
        }

        this.navigationService.navigateToUnauthorized(user.role, state.url);
        return false;
      }),
    );
  }
}