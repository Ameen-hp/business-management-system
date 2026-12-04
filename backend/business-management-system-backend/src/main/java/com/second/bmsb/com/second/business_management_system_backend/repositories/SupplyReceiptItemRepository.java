package com.second.bmsb.com.second.business_management_system_backend.repositories;

import com.second.bmsb.com.second.business_management_system_backend.entities.SupplyReceiptItemEntity;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SupplyReceiptItemRepository
        extends JpaRepository<SupplyReceiptItemEntity, Long> {

    List<SupplyReceiptItemEntity> findByReceipt_IdOrderByIdAsc(
            Long receiptId
    );
}