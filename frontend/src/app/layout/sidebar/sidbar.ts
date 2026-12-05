import { Component, OnInit, Inject, PLATFORM_ID, ChangeDetectorRef } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import {ApiService} from "../../core/guards/interceptors/services/api.service"
import { CustomerResponse } from '../../shared/models/customer.model';
interface SidebarItem {
  label: string;
  icon: string;
  route: string;
  count?: number; // Optional property to hold the count of pending requests
}



interface SidebarSection {
  title: string;
  items: SidebarItem[];
}

type UserRole = 'ADMIN' | 'CUSTOMER';

@Component({
  selector: 'app-admin-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.css',
})
export class AdminSidebar implements OnInit {

 
  sidebarTitle = 'Business Management System';
  sidebarDescription = '';
  footerTitle = 'Business Management System';
  footerDescription = '';

  sidebarSections: SidebarSection[] = [];

  private isBrowser: boolean;

  constructor(
    private router: Router,
    private cdr: ChangeDetectorRef,
    @Inject(PLATFORM_ID) platformId: object,
   private  api:ApiService
  ) {
    this.isBrowser = isPlatformBrowser(platformId);
  }

  ngOnInit(): void {
    // sessionStorage is available only in the browser.
    if (this.isBrowser) {
      this.loadSidebar();
    }

    this.getAllCustomerRequests();
  }

  private loadSidebar(): void {
    if (!this.isBrowser) {
      return;
    }

    const role = sessionStorage.getItem('role')?.toUpperCase();

    if (role === 'CUSTOMER') {
      this.loadCustomerSidebar();
    } else if (role === 'ADMIN') {
      this.loadAdminSidebar();
    } else {
      sessionStorage.clear();
      this.router.navigate(['/login']);
    }

    this.cdr.detectChanges();
  }

  private getUserRole(): UserRole {
    if (!this.isBrowser) {
      return 'ADMIN';
    }

    const role = sessionStorage.getItem('role')?.toUpperCase();

    return role === 'CUSTOMER' ? 'CUSTOMER' : 'ADMIN';
  }

  private loadAdminSidebar(): void {
    this.sidebarTitle = 'Admin Panel';
    this.sidebarDescription = 'Manage your business';
    this.footerTitle = 'Business Management System';
    this.footerDescription = 'Admin Workspace';

    this.sidebarSections = [
      {
        title: 'Main Menu',
        items: [
          {
            label: 'Dashboard',
            icon: '▦',
            route: '/admin/dashboard',
          },
        ],
      },
      {
        title: 'Management',
        items: [
         {
  label: 'Customer Requests',
  icon: '♙',
  route: '/admin/customer/requests',
  count: this.customerRequestCount
},
          {
            label: 'Categories',
            icon: '▤',
            route: '/admin/categories',
          },
          {
            label: 'Products',
            icon: '▣',
            route: '/admin/products',
          },
          {
            label: 'Suppliers',
            icon: '🏭',
            route: '/admin/suppliers',
          },
          {
            label: 'Supplies',
            icon: '📦',
            route: '/admin/supplies',
          },
        ],
      },
      {
        title: 'Transactions',
        items: [
          {
            label: 'Orders',
            icon: '▣',
            route: '/admin/orders',
          },
          {
            label: 'Invoices',
            icon: '▧',
            route: '/admin/invoices',
          },
          {
            label: 'Payments',
            icon: '＄',
            route: '/admin/payments',
          },
          {
            label: 'Shipments',
            icon: '✈',
            route: '/admin/shipments',
          },
        ],
      },
    ];
  }

  private loadCustomerSidebar(): void {
    this.sidebarTitle = 'Customer Portal';
    this.sidebarDescription = 'Shop and manage your orders';
    this.footerTitle = 'Business Management System';
    this.footerDescription = 'Customer Workspace';

    this.sidebarSections = [
      {
        title: 'Shopping',
        items: [
          {
            label: 'Product Catalog',
            icon: '▣',
            route: '/customer/catalog',
          },
          {
            label: 'Shopping Cart',
            icon: '🛒',
            route: '/customer/cart',
          },
          {
            label: 'Checkout',
            icon: '✓',
            route: '/customer/checkout',
          },
        ],
      },
      {
        title: 'My Account',
        items: [
          {
            label: 'My Orders',
            icon: '▤',
            route: '/customer/orders',
          },
          {
            label: 'Track My Order',
            icon: '📦',
            route: '/customer/tracking',
          },
          {
            label: 'My Invoices',
            icon: '▧',
            route: '/customer/invoices',
          },
        ],
      },
    ];
  }

  logout(): void {
    if (!this.isBrowser) {
      return;
    }

    sessionStorage.clear();
    this.router.navigate(['/login']);
  }



  customerRequests: CustomerResponse[] = [];

customerRequestCount = 0;

getAllCustomerRequests(): void {
  this.api.getAllCustomers('I').subscribe({
    next: (response: CustomerResponse[]) => {
      this.customerRequests = response;
      this.customerRequestCount = response.length;

      console.log('Customer Requests:', this.customerRequests);
      console.log('Pending Request Count:', this.customerRequestCount);
    },
    error: (error) => {
      console.error('Error fetching customer requests:', error);
    }
  });
}
}
