import { HttpHeaders, HttpParams } from '@angular/common/http';
import { Department, TaskCard } from './task.model';
import { User } from './user.model';

export interface HttpOptions {
  headers?: HttpHeaders | { [header: string]: string | string[] };
  params?:
    | HttpParams
    | {
        [param: string]:
          | string
          | number
          | boolean
          | ReadonlyArray<string | number | boolean>;
      };
  reportProgress?: boolean;
  withCredentials?: boolean;
  responseType?: any;
}

export interface ApiResponse<T> {
  docs: T[];
  hasNextPage: boolean;
  hasPrevPage: boolean;
  limit: number | null;
  nextPage: number | null;
  page: number | null;
  pagingCounter: number | null;
  prevPage: number | null;
  totalDocs: number | null;
  totalPages: number | null;
}
