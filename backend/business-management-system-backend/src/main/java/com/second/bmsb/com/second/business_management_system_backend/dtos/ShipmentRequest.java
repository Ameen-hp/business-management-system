
package com.second.bmsb.com.second.business_management_system_backend.dtos;

import java.math.BigDecimal;
import java.time.LocalDate;

public record ShipmentRequest(
    Long orderId,
    String deliveryAddress,
    String courier,
    String trackingNumber,
    LocalDate shipmentDate,
    LocalDate expectedDelivery,
    Integer packageCount,
    BigDecimal weight,
    String notes
) {

	public Long orderId() {
		return orderId;
	}

	public String deliveryAddress() {
		return deliveryAddress;
	}

	public String courier() {
		return courier;
	}

	public String trackingNumber() {
		return trackingNumber;
	}

	public LocalDate shipmentDate() {
		return shipmentDate;
	}

	public LocalDate expectedDelivery() {
		return expectedDelivery;
	}

	public Integer packageCount() {
		return packageCount;
	}

	public BigDecimal weight() {
		return weight;
	}

	public String notes() {
		return notes;
	}}
