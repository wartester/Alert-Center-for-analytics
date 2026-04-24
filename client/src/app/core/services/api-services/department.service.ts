import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, map, catchError } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { GenericHttpService } from '../generic/generic-http.service';
import { Department, DepartmentResponse } from '../../models/index';

@Injectable({
  providedIn: 'root',
})
export class DepartmentService extends GenericHttpService {
  private apiUrl = environment.apiUrl;

  constructor(http: HttpClient) {
    super(http);
  }

  /**
   * Get departments with optional search and pagination
   * @param page Page number
   * @param limit Items per page
   * @param searchTerm Optional search term for department name
   */
  getDepartments(
    page: number = 1,
    limit: number = 50,
    searchTerm: string = '',
  ): Observable<DepartmentResponse> {
    return this.post<DepartmentResponse>(
      `${this.apiUrl}/departments/departmentIds`,
      {
        page,
        limit,
        name: searchTerm,
      },
      { withCredentials: true },
      true // use local loader for department lists
    );
  }

  /**
   * Get all departments (convenience method)
   */
  getAllDepartments(): Observable<DepartmentResponse> {
    return this.getDepartments(1, 100); // Get all departments with high limit
  }

  /**
   * Search departments by name
   * @param searchTerm Search term
   */
  searchDepartments(searchTerm: string): Observable<DepartmentResponse> {
    return this.getDepartments(1, 50, searchTerm);
  }

  /**
   * Get department by ID
   * @param id Department ID
   */
  getDepartmentById(id: string): Observable<Department | null> {
    return this.getDepartments().pipe(
      map((response) => {
        const department = response.docs.find((dept) => dept._id === id);
        return department || null;
      }),
      catchError(() => of(null)),
    );
  }
}
