import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CustomerOrderTracker } from './customer-order-tracker';

describe('CustomerOrderTracker', () => {
  let component: CustomerOrderTracker;
  let fixture: ComponentFixture<CustomerOrderTracker>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CustomerOrderTracker],
    }).compileComponents();

    fixture = TestBed.createComponent(CustomerOrderTracker);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
