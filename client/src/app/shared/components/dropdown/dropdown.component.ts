import {
  Component,
  EventEmitter,
  Input,
  OnInit,
  OnChanges,
  Output,
  forwardRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ControlValueAccessor,
  FormsModule,
  FormControl,
  ReactiveFormsModule,
  NG_VALUE_ACCESSOR,
} from '@angular/forms';
import { ClickOutsideDirective } from '../../directives/click-outside.directive';
import { DropdownOption } from '../../../core/models/index';
import { debounceTime, distinctUntilChanged, switchMap } from 'rxjs';
import { UserService } from '../../../core/services';

@Component({
  selector: 'app-dropdown',
  templateUrl: './dropdown.component.html',
  styleUrls: ['./dropdown.component.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, ClickOutsideDirective, ReactiveFormsModule],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => DropdownComponent),
      multi: true,
    },
  ],
})
export class DropdownComponent implements OnInit, OnChanges, ControlValueAccessor {
  @Input() options: DropdownOption[] = [];
  @Input() placeholder: string = 'Select option';
  @Input() multiple: boolean = false;
  @Input() searchable: boolean = true;
  @Input() disabled: boolean = false;
  @Input() maxDisplayTags: number = 2;
  @Input() required: boolean = false;
  @Input() label: string = '';
  @Input() errorMessage: string = 'This field is required';
  @Input() dynamicSearch: boolean = false;

  @Output() selectionChange = new EventEmitter<string | string[]>();

  constructor(private userService: UserService){}

  searchTerm=new FormControl('');
  isOpen: boolean = false;
  selectedIds: string[] = [];
  touched: boolean = false;
  filteredOptions: DropdownOption[] = [];


  // ControlValueAccessor
  onChange: any = () => {};
  onTouched: any = () => {};

  ngOnInit(): void {
    // Initialize filtered options with the provided options
    this.filteredOptions = [...this.options];

    // Only set up dynamic search if explicitly enabled
    if (this.dynamicSearch) {
      this.setupDynamicSearch();
    } else {
      this.setupStaticSearch();
    }
  }

  private setupDynamicSearch(): void {
    this.searchTerm.valueChanges
      .pipe(
        debounceTime(300),
        distinctUntilChanged()
      )
      .subscribe((term: string | null) => {
        if (term && term.trim().length > 0) {
          this.userService.searchUsers(term).subscribe((res) => {
            this.filteredOptions = res.docs.map((user) => ({
              id: user._id,
              label: user.firstName + ' ' + user.lastName,
              data: user,
            }));
          });
        } else {
          this.filteredOptions = [...this.options];
        }
      });
  }

  private setupStaticSearch(): void {
    this.searchTerm.valueChanges
      .pipe(
        debounceTime(300),
        distinctUntilChanged()
      )
      .subscribe((term: string | null) => {
        this.filterOptions(term || '');
      });
  }

  private filterOptions(searchTerm: string): void {
    if (!searchTerm.trim()) {
      this.filteredOptions = [...this.options];
    } else {
      const lowerTerm = searchTerm.toLowerCase();
      this.filteredOptions = this.options.filter(option =>
        option.label.toLowerCase().includes(lowerTerm)
      );
    }
  }

  toggleDropdown(): void {
    if (this.disabled) return;
    this.isOpen = !this.isOpen;
    if (this.isOpen === false && !this.touched) {
      this.touched = true;
      this.onTouched();
    }
  }

  closeDropdown(): void {
    this.isOpen = false;
  }

  stopPropagation(event: MouseEvent): void {
    event.stopPropagation();
  }

  getSelectedLabels(): string[] {
    return this.options
      .filter((option) => this.selectedIds.includes(option.id))
      .map((option) => option.label);
  }

  getOptionIdByLabel(label: string): string {
    const option = this.options.find((opt) => opt.label === label);
    return option ? option.id : '';
  }

  getSelectedCount(): number {
    return this.selectedIds.length;
  }

  toggle(optionId: string, event?: MouseEvent): void {
    if (event) {
      event.stopPropagation();
    }

    if (this.disabled) return;

    if (this.multiple) {
      const index = this.selectedIds.indexOf(optionId);
      if (index === -1) {
        this.selectedIds = [...this.selectedIds, optionId];
      } else {
        this.selectedIds = this.selectedIds.filter((id) => id !== optionId);
      }
    } else {
      this.selectedIds = [optionId];
      this.isOpen = false;
    }

    const result = this.multiple ? this.selectedIds : this.selectedIds[0];
    this.onChange(result);
    this.selectionChange.emit(result);
  }

  isSelected(optionId: string): boolean {
    return this.selectedIds.includes(optionId);
  }

  removeOption(optionId: string, event: MouseEvent): void {
    event.stopPropagation();
    const index = this.selectedIds.indexOf(optionId);
    if (index > -1) {
      this.selectedIds = this.selectedIds.filter((id) => id !== optionId);
      const result = this.multiple ? this.selectedIds : this.selectedIds[0];
      this.onChange(result);
      this.selectionChange.emit(result);
    }
  }

  getFilteredOptions(): DropdownOption[] {
    return this.filteredOptions;
  }

  // ControlValueAccessor methods
  writeValue(value: any): void {
    if (value === null || value === undefined) {
      this.selectedIds = [];
    } else if (Array.isArray(value)) {
      this.selectedIds = value;
    } else {
      this.selectedIds = [value];
    }
  }

  registerOnChange(fn: any): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: any): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled = isDisabled;
  }

  ngOnChanges(): void {
    this.filteredOptions = [...this.options];
    if (!this.dynamicSearch && this.searchTerm.value) {
      this.filterOptions(this.searchTerm.value);
    }
  }
}
