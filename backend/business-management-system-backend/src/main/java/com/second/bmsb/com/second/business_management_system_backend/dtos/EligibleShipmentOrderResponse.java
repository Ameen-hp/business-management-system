
package com.second.bmsb.com.second.business_management_system_backend.dtos;

public record EligibleShipmentOrderResponse(
    Long id,
    String orderNumber,
    Long customerId,
    String status
) {}
