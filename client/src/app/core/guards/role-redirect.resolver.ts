import { Injectable } from '@angular/core';
import { Resolve } from '@angular/router';
import { Store } from '@ngxs/store';
import { AuthState } from '../../store/auth/auth.state';
import { NavigationService } from '../services/navigation.service';
import { Observable } from 'rxjs';
import { take, map } from 'rxjs/operators';

@Injectable({ providedIn: 'root' })
export class RoleBasedRedirectResolver implements Resolve<boolean> {
  constructor(
    private store: Store,
    private navigationService: NavigationService,
  ) {}

  resolve(): Observable<boolean> {
    return this.store.select(AuthState.user).pipe(
      take(1),
      map((user) => {
        this.navigationService.navigateToDefaultPage(user);
        return true;
      }),
    );
  }
}
