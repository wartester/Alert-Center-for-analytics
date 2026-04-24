import { Component, Input, Output, EventEmitter} from '@angular/core';
import { CommonModule } from '@angular/common';
import { TaskCard, TaskStatus } from '../../../../core/models/task.model';

@Component({
  selector: 'app-task-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './task-card.component.html',
  styleUrls: ['./task-card.component.scss'],
})
export class TaskCardComponent {
  @Input() task!: TaskCard;
  @Output() statusChange = new EventEmitter<TaskStatus>();
  @Output() viewDetails = new EventEmitter<void>();

  ngOnInit(){
    // Optional: Remove this console.warn in production
    // console.warn("CREATING");
  }

  getTimeAgo(date: string): string {
    if (!date) return 'Unknown';

    const now = new Date();
    const diffInMs = now.getTime() - new Date(date).getTime();
    const diffInMinutes = Math.floor(diffInMs / (1000 * 60));
    const diffInHours = Math.floor(diffInMinutes / 60);
    const diffInDays = Math.floor(diffInHours / 24);

    if (diffInMinutes < 1) {
      return 'less than a minute ago';
    } else if (diffInMinutes < 60) {
      return `${diffInMinutes} minute${diffInMinutes === 1 ? '' : 's'} ago`;
    } else if (diffInHours < 24) {
      return `${diffInHours} hour${diffInHours === 1 ? '' : 's'} ago`;
    } else {
      return `${diffInDays} day${diffInDays === 1 ? '' : 's'} ago`;
    }
  }

  getCommentsCount(): number {
    return this.task.noOfComments || 0;
  }

  getAttachmentsCount(): number {
    return this.task.noOfAttachments || 0;
  }

  getLastUpdatedTime(): string {
    const lastUpdated = this.task.lastUpdatedAt || this.task.createdAt;
    return this.getTimeAgo(lastUpdated);
  }
}
