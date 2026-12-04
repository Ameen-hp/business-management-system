package com.second.bmsb.com.second.business_management_system_backend.dtos;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import lombok.Getter;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
public class SupplyReceiveRequestDto {

    @NotEmpty(message = "At least one item is required")
    private List<@Valid SupplyReceiveItemRequestDto> items;

    @Getter
    @Setter
    public static class SupplyReceiveItemRequestDto {

        @NotNull(message = "Supply item ID is required")
        private Long supplyItemId;

        @NotNull(message = "Received quantity is required")
        @Positive(message = "Received quantity must be greater than zero")
        private Integer receivedQuantity;

		public Long getSupplyItemId() {
			return supplyItemId;
		}

		public void setSupplyItemId(Long supplyItemId) {
			this.supplyItemId = supplyItemId;
		}

		public Integer getReceivedQuantity() {
			return receivedQuantity;
		}

		public void setReceivedQuantity(Integer receivedQuantity) {
			this.receivedQuantity = receivedQuantity;
		}
        
        
    }
}