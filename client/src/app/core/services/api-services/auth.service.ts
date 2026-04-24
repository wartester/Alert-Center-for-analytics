import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../../environments/environment';
import { Observable } from 'rxjs';
import { GenericHttpService } from '../generic/generic-http.service';
import { User, LoginResponse } from '../../models/index';

@Injectable({
  providedIn: 'root',
})
export class AuthService extends GenericHttpService {
  apiUrl = environment.apiUrl;

  constructor(http: HttpClient) {
    super(http);
  }

  /**
   * Log in with employee ID and password
   * @param EID Employee ID
   * @param password Password
   */
  login(EID: string, password: string): Observable<LoginResponse> {
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
    });

    return this.post<LoginResponse>(
      `${this.apiUrl}/auth/login`,
      { EID, password },
      { headers, withCredentials: true }
    );
  }

  /**
   * Log out current user
   */
  logout(): Observable<{ message: string }> {
    return this.post<{ message: string }>(
      `${this.apiUrl}/auth/logout`,
      {},
      { withCredentials: true }
    );
  }
}
