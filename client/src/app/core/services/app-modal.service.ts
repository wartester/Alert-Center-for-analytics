import { Injectable } from '@angular/core';
import { Subject, Observable } from 'rxjs';
import { AppModalConfig, AppModalResult } from '../models/index';


@Injectable({
  providedIn: 'root',
})
export class AppModalService {
  private modalSubject = new Subject<AppModalConfig | null>();
  private resultSubject = new Subject<AppModalResult>();

  modal$ = this.modalSubject.asObservable();
  result$ = this.resultSubject.asObservable();

  open(config: AppModalConfig): Observable<AppModalResult> {
    this.modalSubject.next(config);
    return this.result$;
  }

  close(): void {
    this.modalSubject.next(null);
  }

  confirm(data?: any): void {
    this.resultSubject.next({ confirmed: true, data });
    this.close();
  }

  cancel(): void {
    this.resultSubject.next({ confirmed: false });
    this.close();
  }
}
