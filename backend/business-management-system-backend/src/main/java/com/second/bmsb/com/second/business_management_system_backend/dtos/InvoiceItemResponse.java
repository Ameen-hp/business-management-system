
package com.second.bmsb.com.second.business_management_system_backend.dtos;

import java.math.BigDecimal;

public record InvoiceItemResponse(
    Long productId,
    String productName,
    String sku,
    Integer quantity,
    BigDecimal unitPrice,
    BigDecimal lineTotal
) {

	public Long productId() {
		return productId;
	}

	public String productName() {
		return productName;
	}

	public String sku() {
		return sku;
	}

	public Integer quantity() {
		return quantity;
	}

	public BigDecimal unitPrice() {
		return unitPrice;
	}

	public BigDecimal lineTotal() {
		return lineTotal;
	}
}
