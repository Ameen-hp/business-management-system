
package com.second.bmsb.com.second.business_management_system_backend.dtos;

import java.math.BigDecimal;
import java.time.LocalDate;

public record ShipmentResponse(
    Long id,
    String shipmentNumber,
    Long orderId,
    String orderNumber,
    Long customerId,
    String deliveryAddress,
    String courier,
    String trackingNumber,
    LocalDate shipmentDate,
    LocalDate expectedDelivery,
    Integer packageCount,
    BigDecimal weight,
    String status,
    String notes
) {

	public Long id() {
		return id;
	}

	public String shipmentNumber() {
		return shipmentNumber;
	}

	public Long orderId() {
		return orderId;
	}

	public String orderNumber() {
		return orderNumber;
	}

	public Long customerId() {
		return customerId;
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

	public String status() {
		return status;
	}

	public String notes() {
		return notes;
	}}
