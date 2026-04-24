import { TaskCard } from './task.model';

export interface DropdownOption {
  id: string;
  label: string;
  data?: any;
}

export interface FilterOption {
  id?: string;
  name: string;
  selected: boolean;
}

export interface KanbanColumn {
  id: string;
  title: string;
  tasks: TaskCard[];
  allowDrop?: boolean;
  customClass?: string;
  color?: string;
  page?: number;
  hasMore?: boolean;
  loading?: boolean;
  limit?: number;
}

export interface AppModalConfig {
  title?: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  itemName?: string;
  iconType?: 'warning' | 'danger';
  customClass?: string;
}

export interface AppModalResult {
  confirmed: boolean;
  data?: any;
}
