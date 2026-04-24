import { ApplicationConfig, importProvidersFrom } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { NgxsModule } from '@ngxs/store';
import { NgxsLoggerPluginModule } from '@ngxs/logger-plugin';
import { NgxsReduxDevtoolsPluginModule } from '@ngxs/devtools-plugin';
import { NgxsStoragePluginModule } from '@ngxs/storage-plugin';
import { routes } from './app.routes';
import { provideToastr } from 'ngx-toastr';
import { provideAnimations } from '@angular/platform-browser/animations';
import { AuthState } from './store/auth/auth.state';
import { errorInterceptor } from './core/interceptors/error.interceptor';
import { LoaderInterceptor } from './core/interceptors/global-loader.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),
    provideAnimations(),
    provideToastr(),
    // Use the new functional interceptor approach
    provideHttpClient(
      withInterceptors([errorInterceptor, LoaderInterceptor]),
    ),
    importProvidersFrom(
      NgxsModule.forRoot([AuthState], {
        developmentMode: true,
      }),
      NgxsStoragePluginModule.forRoot({
        keys: ['auth.user'],
        storage: 0, // 0 for localStorage, 1 for sessionStorage
      }),
      NgxsLoggerPluginModule.forRoot({
        disabled: false,
        collapsed: false,
      }),
      NgxsReduxDevtoolsPluginModule.forRoot({
        disabled: false,
      }),
    ),
  ],
};
