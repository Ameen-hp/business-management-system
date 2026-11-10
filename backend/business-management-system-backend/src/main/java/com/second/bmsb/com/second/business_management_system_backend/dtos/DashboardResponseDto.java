package com.second.bmsb.com.second.business_management_system_backend.dtos;

import java.math.BigDecimal;
import java.util.List;

public record DashboardResponseDto(
        long totalProducts,
        long totalCustomers,
        long totalOrders,
        BigDecimal totalRevenue,
        List<MonthlySalesDto> monthlySales,
        List<RecentOrderDto> recentOrders,
        List<InventoryAlertDto> inventoryAlerts
) {
    public record MonthlySalesDto(
            String month,
            BigDecimal sales,
            long orders
    ) {}

    public record RecentOrderDto(
            String orderNumber,
            String customer,
            String date,
            BigDecimal amount,
            String status
    ) {}

    public record InventoryAlertDto(
            String name,
            String sku,
            int stock,
            String level
    ) {}
}