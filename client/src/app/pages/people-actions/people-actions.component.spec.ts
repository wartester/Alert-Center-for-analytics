import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PeopleActionsComponent } from './people-actions.component';

describe('PeopleActionsComponent', () => {
  let component: PeopleActionsComponent;
  let fixture: ComponentFixture<PeopleActionsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PeopleActionsComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(PeopleActionsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
