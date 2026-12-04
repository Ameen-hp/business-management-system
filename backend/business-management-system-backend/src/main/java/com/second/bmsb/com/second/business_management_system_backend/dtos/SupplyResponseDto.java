
package com.second.bmsb.com.second.business_management_system_backend.dtos;

import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
public class SupplyResponseDto {

    private Long id;
    private String supplyNumber;

    private Long supplierId;
    private String supplierCode;
    private String supplierName;

    private String status;

    private LocalDate orderedOn;
    private LocalDate expectedDeliveryDate;

    private String notes;

    private Integer totalOrderedQuantity;
    private Integer totalReceivedQuantity;
    private Integer totalRemainingQuantity;

    private List<SupplyItemResponseDto> items;

    private LocalDateTime createdOn;
    private LocalDateTime updatedOn;
	public Long getId() {
		return id;
	}
	public void setId(Long id) {
		this.id = id;
	}
	public String getSupplyNumber() {
		return supplyNumber;
	}
	public void setSupplyNumber(String supplyNumber) {
		this.supplyNumber = supplyNumber;
	}
	public Long getSupplierId() {
		return supplierId;
	}
	public void setSupplierId(Long supplierId) {
		this.supplierId = supplierId;
	}
	public String getSupplierCode() {
		return supplierCode;
	}
	public void setSupplierCode(String supplierCode) {
		this.supplierCode = supplierCode;
	}
	public String getSupplierName() {
		return supplierName;
	}
	public void setSupplierName(String supplierName) {
		this.supplierName = supplierName;
	}
	public String getStatus() {
		return status;
	}
	public void setStatus(String status) {
		this.status = status;
	}
	public LocalDate getOrderedOn() {
		return orderedOn;
	}
	public void setOrderedOn(LocalDate orderedOn) {
		this.orderedOn = orderedOn;
	}
	public LocalDate getExpectedDeliveryDate() {
		return expectedDeliveryDate;
	}
	public void setExpectedDeliveryDate(LocalDate expectedDeliveryDate) {
		this.expectedDeliveryDate = expectedDeliveryDate;
	}
	public String getNotes() {
		return notes;
	}
	public void setNotes(String notes) {
		this.notes = notes;
	}
	public Integer getTotalOrderedQuantity() {
		return totalOrderedQuantity;
	}
	public void setTotalOrderedQuantity(Integer totalOrderedQuantity) {
		this.totalOrderedQuantity = totalOrderedQuantity;
	}
	public Integer getTotalReceivedQuantity() {
		return totalReceivedQuantity;
	}
	public void setTotalReceivedQuantity(Integer totalReceivedQuantity) {
		this.totalReceivedQuantity = totalReceivedQuantity;
	}
	public Integer getTotalRemainingQuantity() {
		return totalRemainingQuantity;
	}
	public void setTotalRemainingQuantity(Integer totalRemainingQuantity) {
		this.totalRemainingQuantity = totalRemainingQuantity;
	}
	public List<SupplyItemResponseDto> getItems() {
		return items;
	}
	public void setItems(List<SupplyItemResponseDto> items) {
		this.items = items;
	}
	public LocalDateTime getCreatedOn() {
		return createdOn;
	}
	public void setCreatedOn(LocalDateTime createdOn) {
		this.createdOn = createdOn;
	}
	public LocalDateTime getUpdatedOn() {
		return updatedOn;
	}
	public void setUpdatedOn(LocalDateTime updatedOn) {
		this.updatedOn = updatedOn;
	}
    
}
