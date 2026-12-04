package com.second.bmsb.com.second.business_management_system_backend.services;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.second.bmsb.com.second.business_management_system_backend.dtos.DashboardResponseDto;
import com.second.bmsb.com.second.business_management_system_backend.entities.CustomerEntity;
import com.second.bmsb.com.second.business_management_system_backend.entities.InventoryEntity;
import com.second.bmsb.com.second.business_management_system_backend.entities.OrderEntity;
import com.second.bmsb.com.second.business_management_system_backend.entities.OrderEntity.OrderStatus;
import com.second.bmsb.com.second.business_management_system_backend.repositories.CustomerRepository;
import com.second.bmsb.com.second.business_management_system_backend.repositories.InventoryRepository;
import com.second.bmsb.com.second.business_management_system_backend.repositories.OrderRepository;
import com.second.bmsb.com.second.business_management_system_backend.repositories.ProductRepository;

@Service
public class DashboardService {

    private static final String ADMIN_EMAIL = "admin@gmail.com";

    private static final List<OrderStatus> EXCLUDED_STATUSES =
            List.of(OrderStatus.Pending, OrderStatus.Cancelled);

    private final ProductRepository productRepository;
    private final CustomerRepository customerRepository;
    private final OrderRepository orderRepository;
    private final InventoryRepository inventoryRepository;

    public DashboardService(
            ProductRepository productRepository,
            CustomerRepository customerRepository,
            OrderRepository orderRepository,
            InventoryRepository inventoryRepository) {

        this.productRepository = productRepository;
        this.customerRepository = customerRepository;
        this.orderRepository = orderRepository;
        this.inventoryRepository = inventoryRepository;
    }

    @Transactional(readOnly = true)
    public DashboardResponseDto getDashboardData() {

        // 1. Dashboard totals

        long totalProducts = productRepository.count();

        long totalCustomers = customerRepository.count();

        if (customerRepository.existsByEmailIgnoreCase(ADMIN_EMAIL)) {
            totalCustomers--;
        }

        long totalOrders = orderRepository.count();

        BigDecimal totalRevenue =
                orderRepository.calculateTotalRevenue(EXCLUDED_STATUSES);

        // 2. Monthly sales for the current year

        int currentYear = LocalDateTime.now().getYear();

        LocalDateTime startOfYear =
                LocalDateTime.of(currentYear, 1, 1, 0, 0);

        LocalDateTime startOfNextYear =
                startOfYear.plusYears(1);

        List<OrderEntity> yearlyOrders =
                orderRepository.findByOrderDateGreaterThanEqualAndOrderDateLessThan(
                        startOfYear,
                        startOfNextYear
                );

        List<DashboardResponseDto.MonthlySalesDto> monthlySales =
                new ArrayList<>();

        for (int month = 1; month <= 12; month++) {

            final int selectedMonth = month;

            List<OrderEntity> monthOrders = yearlyOrders.stream()
                    .filter(order ->
                            order.getOrderDate().getMonthValue() == selectedMonth)
                    .filter(order ->
                            !EXCLUDED_STATUSES.contains(order.getStatus()))
                    .toList();

            BigDecimal sales = monthOrders.stream()
                    .map(OrderEntity::getTotalAmount)
                    .filter(amount -> amount != null)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            monthlySales.add(
                    new DashboardResponseDto.MonthlySalesDto(
                            startOfYear.plusMonths(month - 1)
                                    .format(DateTimeFormatter.ofPattern("MMM")),
                            sales,
                            monthOrders.size()
                    )
            );
        }

        // 3. Recent five orders

        List<OrderEntity> recentOrderEntities =
                orderRepository.findAllByOrderByOrderDateDesc(
                        PageRequest.of(0, 5)
                );

        List<Long> customerIds = recentOrderEntities.stream()
                .map(OrderEntity::getCustomerId)
                .filter(id -> id != null)
                .distinct()
                .toList();

        Map<Long, CustomerEntity> customers =
                customerRepository.findAllById(customerIds)
                        .stream()
                        .collect(Collectors.toMap(
                                CustomerEntity::getId,
                                Function.identity()
                        ));

        List<DashboardResponseDto.RecentOrderDto> recentOrders =
                recentOrderEntities.stream()
                        .map(order -> {

                            CustomerEntity customer =
                                    customers.get(order.getCustomerId());

                            String customerName = customer != null
                                    ? customer.getFullName()
                                    : "Unknown Customer";

                            return new DashboardResponseDto.RecentOrderDto(
                                    order.getOrderNumber(),
                                    customerName,
                                    order.getOrderDate().format(
                                            DateTimeFormatter.ofPattern(
                                                    "yyyy-MM-dd")),
                                    order.getTotalAmount(),
                                    order.getStatus().name()
                            );
                        })
                        .toList();

        // 4. Inventory alerts

        List<DashboardResponseDto.InventoryAlertDto> inventoryAlerts =
                inventoryRepository.findAllWithProduct()
                        .stream()
                        .filter(this::isLowStock)
                        .map(inventory -> {

                            int availableStock = Math.max(
                                    0,
                                    inventory.getQuantity()
                                            - inventory.getReservedQuantity()
                            );

                            String level = availableStock <= 0
                                    ? "Critical"
                                    : "Low Stock";

                            return new DashboardResponseDto.InventoryAlertDto(
                                    inventory.getProduct().getName(),
                                    inventory.getProduct().getLegalId(),
                                    availableStock,
                                    level
                            );
                        })
                        .toList();

        return new DashboardResponseDto(
                totalProducts,
                totalCustomers,
                totalOrders,
                totalRevenue,
                monthlySales,
                recentOrders,
                inventoryAlerts
        );
    }

    private boolean isLowStock(InventoryEntity inventory) {

        int availableStock =
                inventory.getQuantity() - inventory.getReservedQuantity();

        return availableStock <= inventory.getReorderLevel();
    }
}