import { Routes } from '@angular/router';
import { AuthRoleGuard } from './core/guards/auth-role.guard';
import { RoleBasedRedirectResolver } from './core/guards/role-redirect.resolver';

export const routes: Routes = [
  {
    path: '',
    resolve: { redirect: RoleBasedRedirectResolver },
    children: [],
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./pages/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: '',
    loadComponent: () =>
      import('./shared/components/layout/main-layout/main-layout.component').then(
        (m) => m.MainLayoutComponent,
      ),
    children: [
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./pages/dashboard/dashboard.component').then(
            (m) => m.DashboardComponent,
          ),
        canActivate: [AuthRoleGuard],
      },
      {
        path: 'people-actions',
        loadComponent: () =>
          import('./pages/people-actions/people-actions.component').then(
            (m) => m.PeopleActionsComponent,
          ),
        canActivate: [AuthRoleGuard],
      },
      {
        path: 'reports',
        loadComponent: () =>
          import('./pages/reports/reports.component').then(
            (m) => m.ReportsComponent,
          ),
        canActivate: [AuthRoleGuard],
      },
      {
        path: 'chatbot/:taskId',
        loadComponent: () =>
          import('./pages/chatbot/chatbot.component').then(
            (m) => m.ChatbotComponent,
          ),
        canActivate: [AuthRoleGuard],
      },
      {
        path: 'archived-tasks',
        loadComponent: () =>
          import('./pages/archived-tasks/archived-tasks.component').then(
            (m) => m.ArchivedTasksComponent,
          ),
        canActivate: [AuthRoleGuard],
      },
      {
        path: 'error/:id',
        loadComponent: () =>
          import('./pages/error/error.component').then(
            (m) => m.ErrorComponent,
          ),
      },
    ],
  },
  {
    path: '**',
    redirectTo: '/error/404',
  },
];
