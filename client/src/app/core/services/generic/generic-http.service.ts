import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { HttpOptions } from '../../models/index';

@Injectable({
  providedIn: 'root',
})
export class GenericHttpService {
  constructor(protected http: HttpClient) {}

  /**
   * Make a GET HTTP request
   * @param url The URL to request
   * @param options HTTP options
   * @param useLocalLoader Whether to use local loader instead of global
   */
  public get<T>(
    url: string,
    options?: HttpOptions,
    useLocalLoader: boolean = false,
  ): Observable<T> {
    const headers = this.addLoaderHeaders(options?.headers, useLocalLoader);
    const updatedOptions = { ...options, headers };

    return this.http.get<T>(url, updatedOptions).pipe(
      catchError((error) => this.handleError(error)),
    );
  }

  /**
   * Make a POST HTTP request
   * @param url The URL to request
   * @param body Request body
   * @param options HTTP options
   * @param useLocalLoader Whether to use local loader instead of global
   */
  public post<T>(
    url: string,
    body: any,
    options?: HttpOptions,
    useLocalLoader: boolean = false,
  ): Observable<T> {
    const headers = this.addLoaderHeaders(options?.headers, useLocalLoader);
    const updatedOptions = { ...options, headers };

    return this.http.post<T>(url, body, updatedOptions).pipe(
      catchError((error) => this.handleError(error)),
    );
  }

  /**
   * Make a PUT HTTP request
   * @param url The URL to request
   * @param body Request body
   * @param options HTTP options
   * @param useLocalLoader Whether to use local loader instead of global
   */
  public put<T>(
    url: string,
    body: any,
    options?: HttpOptions,
    useLocalLoader: boolean = false,
  ): Observable<T> {
    const headers = this.addLoaderHeaders(options?.headers, useLocalLoader);
    const updatedOptions = { ...options, headers };

    return this.http.put<T>(url, body, updatedOptions).pipe(
      catchError((error) => this.handleError(error)),
    );
  }

  /**
   * Make a DELETE HTTP request
   * @param url The URL to request
   * @param options HTTP options
   * @param useLocalLoader Whether to use local loader instead of global
   */
  public delete<T>(
    url: string,
    options?: HttpOptions,
    useLocalLoader: boolean = false,
  ): Observable<T> {
    const headers = this.addLoaderHeaders(options?.headers, useLocalLoader);
    const updatedOptions = { ...options, headers };

    return this.http.delete<T>(url, updatedOptions).pipe(
      catchError((error) => this.handleError(error)),
    );
  }

  /**
   * Add loader control headers to HTTP requests
   */
  private addLoaderHeaders(
    existingHeaders?: HttpHeaders | { [header: string]: string | string[] },
    useLocalLoader: boolean = false,
  ): HttpHeaders {
    let headers = existingHeaders instanceof HttpHeaders 
      ? existingHeaders 
      : new HttpHeaders(existingHeaders || {});

    if (useLocalLoader) {
      headers = headers.set('X-Use-Local-Loader', 'true');
    }

    return headers;
  }

  /**
   * Handle HTTP errors
   * @param error The HTTP error
   */
  private handleError(error: HttpErrorResponse): Observable<never> {
    console.error('HTTP Error:', error);
    return throwError(() => error);
  }
}
