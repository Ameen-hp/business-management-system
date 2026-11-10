
package com.second.bmsb.com.second.business_management_system_backend.dtos;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record InvoiceResponse(
    Long id,
    String invoiceNumber,
    Long orderId,
    Long customerId,
    LocalDate issueDate,
    BigDecimal totalAmount,
    String paymentStatus,
    List<InvoiceItemResponse> items
) {

	public Long id() {
		return id;
	}

	public String invoiceNumber() {
		return invoiceNumber;
	}

	public Long orderId() {
		return orderId;
	}

	public Long customerId() {
		return customerId;
	}

	public LocalDate issueDate() {
		return issueDate;
	}

	public BigDecimal totalAmount() {
		return totalAmount;
	}

	public String paymentStatus() {
		return paymentStatus;
	}

	public List<InvoiceItemResponse> items() {
		return items;
	}
}
