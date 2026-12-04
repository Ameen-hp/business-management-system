package com.second.bmsb.com.second.business_management_system_backend.dtos;

import java.math.BigDecimal;

public record EligibleShipmentOrderItemResponse(
    Long productId,
    String productName,
    String sku,
    Integer quantity,
    BigDecimal unitPrice,
    BigDecimal lineTotal,
    String productImage,
    String productImageContentType
) {}