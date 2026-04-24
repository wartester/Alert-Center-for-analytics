import { Injectable, NgZone } from "@angular/core";
import { Observable, Subscriber } from "rxjs";

@Injectable({
    providedIn: 'root',
  })
  export class EventSourceService {
    private eventSource: EventSource | null = null;
  
    constructor(private zone: NgZone) {}
  
    getEventSource(url: string, options: EventSourceInit): EventSource {
      return new EventSource(url, options);
    }
  
    connectToServerSentEvents(
      url: string,
      options: EventSourceInit,
    ): Observable<MessageEvent> {
      this.eventSource = this.getEventSource(url, options);
  
      return new Observable((subscriber: Subscriber<MessageEvent>) => {
        this.eventSource!.onerror = (error) => {
          this.zone.run(() => subscriber.error(error));
        };
  
        this.eventSource!.onopen = () => {
          this.zone.run(() => {
            console.log('EventSource connection opened');
          });
        };
  
        // Listen to default 'message' events (which your backend sends)
        this.eventSource!.onmessage = (event: MessageEvent) => {
          this.zone.run(() => subscriber.next(event));
        };
      });
    }
  
    onConnectionOpen(callback: () => void): void {
      if (this.eventSource) {
        this.eventSource.onopen = () => {
          this.zone.run(callback);
        };
      }
    }
  
    onConnectionClose(callback: () => void): void {
      if (this.eventSource) {
        this.eventSource.onerror = () => {
          this.zone.run(callback);
        };
      }
    }
  
    close(): void {
      if (!this.eventSource) {
        return;
      }
  
      this.eventSource.close();
      this.eventSource = null;
    }
  }
  