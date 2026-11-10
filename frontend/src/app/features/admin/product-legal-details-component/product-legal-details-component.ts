import { Component, OnInit } from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from '../../../core/guards/interceptors/services/api.service';
import { ProductResponse } from '../../../shared/models/product.model';

@Component({
  selector: 'app-product-legal-details',
  standalone: true,
  imports: [CommonModule, DatePipe],
  templateUrl: './product-legal-details-component.html',
})
export class ProductLegalDetailsComponent implements OnInit {
  product: ProductResponse | null = null;
  loading = true;
  errorMessage = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private apiService: ApiService,
  ) {}

  ngOnInit(): void {
    const legalId = this.route.snapshot.paramMap.get('legalId');

    if (!legalId) {
      this.errorMessage = 'No Legal ID was provided.';
      this.loading = false;
      return;
    }

    this.apiService.getProductByLegalId(legalId).subscribe({
      next: (response) => {
        this.product = response;
        this.loading = false;
      },
      error: (error) => {
        this.errorMessage =
          error.status === 404
            ? 'No product was found for this Legal ID.'
            : 'Unable to load product details. Please try again.';
        this.loading = false;
      },
    });
  }

  goBack(): void {
    this.router.navigate(['/products']);
  }
}
