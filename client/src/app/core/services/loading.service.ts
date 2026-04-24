import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class LoaderService {
  private globalLoadingSubject = new BehaviorSubject<boolean>(false);
  private localLoadingSubject = new BehaviorSubject<boolean>(false);
  

  private globalRequestCount = 0;
  private localRequestCount = 0;

  constructor() {}

  // Observable for global loading state
  get isLoading$(): Observable<boolean> {
    return this.globalLoadingSubject.asObservable();
  }

  // Observable for local loading state
  get isLocalLoading$(): Observable<boolean> {
    return this.localLoadingSubject.asObservable();
  }

  // Show the loader
  show(isLocal: boolean = false): void {
    if (isLocal) {
      this.localRequestCount++;
      if (this.localRequestCount === 1) {
        this.localLoadingSubject.next(true);
      }
    } else {
      this.globalRequestCount++;
      if (this.globalRequestCount === 1) {
        this.globalLoadingSubject.next(true);
      }
    }
  }

  // Hide the loader
  hide(isLocal: boolean = false): void {
    if (isLocal) {
      this.localRequestCount = Math.max(0, this.localRequestCount - 1);
      if (this.localRequestCount === 0) {
        this.localLoadingSubject.next(false);
      }
    } else {
      this.globalRequestCount = Math.max(0, this.globalRequestCount - 1);
      if (this.globalRequestCount === 0) {
        this.globalLoadingSubject.next(false);
      }
    }
  }
}
