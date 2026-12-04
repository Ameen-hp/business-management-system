import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SupplyDetails } from './supply-details';

describe('SupplyDetails', () => {
  let component: SupplyDetails;
  let fixture: ComponentFixture<SupplyDetails>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SupplyDetails],
    }).compileComponents();

    fixture = TestBed.createComponent(SupplyDetails);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
