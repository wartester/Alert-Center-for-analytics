import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { GenericHttpService } from '../generic/generic-http.service';
import { UserResponse } from '../../models/index';

@Injectable({
  providedIn: 'root',
})
export class UserService extends GenericHttpService {
  private apiUrl = environment.apiUrl;

  constructor(http: HttpClient) {
    super(http);
  }

  /**
   * Get users with optional filters and pagination
   * @param page Page number
   * @param limit Items per page
   * @param searchTerm Search term
   */
  getUsers(
    page: number = 1,
    limit: number = 50,
    searchTerm: string = '',
  ): Observable<UserResponse> {
    return this.post<UserResponse>(
      `${this.apiUrl}/users/getUsers`,
      {
        page,
        limit,
        name: searchTerm,
      },
      { withCredentials: true },
      true 
    );
  }

  /**
   * Search users by name (convenience method)
   * @param searchTerm Search term
   * @param page Page number
   * @param limit Items per page
   */
  searchUsers(
    searchTerm: string,
    page: number = 1,
    limit: number = 10,
  ): Observable<UserResponse> {
    return this.post<UserResponse>(
      `${this.apiUrl}/users/getUserIds`,
      {
        page,
        limit,
        name: searchTerm,
      },
      { withCredentials: true },
      true 
    );
  }

  /**
   * Add comment to a task
   * @param taskId Task ID
   * @param comment Comment text
   */
  addcomment(taskId: string, comment: string): Observable<any> {
    return this.post<any>(
      `${this.apiUrl}/tasks/addComment/${taskId}`,
      { comment },
      { withCredentials: true },
      true 
    );
  }
}
