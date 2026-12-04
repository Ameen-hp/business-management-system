package com.second.bmsb.com.second.business_management_system_backend.dtos;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record EligibleShipmentOrderResponse(
    Long id,
    String orderNumber,
    Long customerId,
    String status,
    BigDecimal totalAmount,
    LocalDateTime orderDate,
    List<EligibleShipmentOrderItemResponse> items
) {}