package com.second.bmsb.com.second.business_management_system_backend.entities;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(
    name = "supply_receipt_items",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_receipt_items_receipt_supply_item",
            columnNames = {"receipt_id", "supply_item_id"}
        )
    }
)
@Getter
@Setter
public class SupplyReceiptItemEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "receipt_id", nullable = false)
    private SupplyReceiptEntity receipt;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "supply_item_id", nullable = false)
    private SupplyItemEntity supplyItem;

    @Column(name = "quantity_received", nullable = false)
    private Integer quantityReceived;

	public Long getId() {
		return id;
	}

	public void setId(Long id) {
		this.id = id;
	}

	public SupplyReceiptEntity getReceipt() {
		return receipt;
	}

	public void setReceipt(SupplyReceiptEntity receipt) {
		this.receipt = receipt;
	}

	public SupplyItemEntity getSupplyItem() {
		return supplyItem;
	}

	public void setSupplyItem(SupplyItemEntity supplyItem) {
		this.supplyItem = supplyItem;
	}

	public Integer getQuantityReceived() {
		return quantityReceived;
	}

	public void setQuantityReceived(Integer quantityReceived) {
		this.quantityReceived = quantityReceived;
	}
    
    
}