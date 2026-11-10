import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProductLegalDetailsComponent } from './product-legal-details-component';

describe('ProductLegalDetailsComponent', () => {
  let component: ProductLegalDetailsComponent;
  let fixture: ComponentFixture<ProductLegalDetailsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductLegalDetailsComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ProductLegalDetailsComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
