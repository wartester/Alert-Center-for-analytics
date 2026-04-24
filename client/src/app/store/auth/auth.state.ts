import { State, Action, StateContext, Selector } from '@ngxs/store';
import { Injectable } from '@angular/core';
import { User } from '../../core/models/user.model';
import { AuthService } from '../../core/services/api-services/auth.service';
import { tap } from 'rxjs/operators';
import { LoginUser, LogoutUser ,SetUser, ClearUser} from './auth.actions';


export interface AuthStateModel {
  user: User | null;
}

@State<AuthStateModel>({
  name: 'auth',
  defaults: {
    user: null,
  },
})
@Injectable()
export class AuthState {
  constructor(private authService: AuthService) {}

  @Selector()
  static user(state: AuthStateModel): User | null {
    return state.user;
  }

  @Selector()
  static role(state: AuthStateModel): string | null {
    return state.user?.role || null;
  }

  @Selector()
  static isAuthenticated(state: AuthStateModel): boolean {
    return state.user !== null;
  }

  @Action(LoginUser)
  loginUser(ctx: StateContext<AuthStateModel>, action: LoginUser) {
    return this.authService.login(action.EID, action.password).pipe(
      tap((response) => {
        ctx.patchState({
          user: response.user,
        });
      }),
    );
  }

  @Action(LogoutUser)
  logoutUser(ctx: StateContext<AuthStateModel>) {
    return this.authService.logout().pipe(
      tap(() => {
        ctx.setState({ user: null });
      }),
    );
  }

  @Action(SetUser)
  setUser(ctx: StateContext<AuthStateModel>, action: SetUser) {
    ctx.patchState({ user: action.payload });
  }

  @Action(ClearUser)
  clearUser(ctx: StateContext<AuthStateModel>) {
    ctx.patchState({ user: null });
  }
}
