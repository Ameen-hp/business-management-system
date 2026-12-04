package com.second.bmsb.com.second.business_management_system_backend.entities;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(
    name = "supply_receipts",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_supply_receipts_receipt_number",
            columnNames = "receipt_number"
        )
    }
)
@Getter
@Setter
public class SupplyReceiptEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(
        name = "receipt_number",
        nullable = false,
        length = 50
    )
    private String receiptNumber;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "supply_id", nullable = false)
    private SupplyEntity supply;

    @Column(name = "received_on", nullable = false)
    private LocalDate receivedOn;

    @Column(name = "received_by", length = 100)
    private String receivedBy;

    @Column(length = 1000)
    private String notes;

    @OneToMany(
        mappedBy = "receipt",
        cascade = CascadeType.ALL,
        orphanRemoval = true
    )
    private List<SupplyReceiptItemEntity> receiptItems = new ArrayList<>();

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdOn;

    @PrePersist
    protected void onCreate() {
        createdOn = LocalDateTime.now();
    }

	public Long getId() {
		return id;
	}

	public void setId(Long id) {
		this.id = id;
	}

	public String getReceiptNumber() {
		return receiptNumber;
	}

	public void setReceiptNumber(String receiptNumber) {
		this.receiptNumber = receiptNumber;
	}

	public SupplyEntity getSupply() {
		return supply;
	}

	public void setSupply(SupplyEntity supply) {
		this.supply = supply;
	}

	public LocalDate getReceivedOn() {
		return receivedOn;
	}

	public void setReceivedOn(LocalDate receivedOn) {
		this.receivedOn = receivedOn;
	}

	public String getReceivedBy() {
		return receivedBy;
	}

	public void setReceivedBy(String receivedBy) {
		this.receivedBy = receivedBy;
	}

	public String getNotes() {
		return notes;
	}

	public void setNotes(String notes) {
		this.notes = notes;
	}

	public List<SupplyReceiptItemEntity> getReceiptItems() {
		return receiptItems;
	}

	public void setReceiptItems(List<SupplyReceiptItemEntity> receiptItems) {
		this.receiptItems = receiptItems;
	}

	public LocalDateTime getCreatedOn() {
		return createdOn;
	}

	public void setCreatedOn(LocalDateTime createdOn) {
		this.createdOn = createdOn;
	}
    
    
}
