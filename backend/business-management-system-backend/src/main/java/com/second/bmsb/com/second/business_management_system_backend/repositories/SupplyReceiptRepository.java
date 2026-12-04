package com.second.bmsb.com.second.business_management_system_backend.repositories;

import com.second.bmsb.com.second.business_management_system_backend.entities.SupplyReceiptEntity;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SupplyReceiptRepository
        extends JpaRepository<SupplyReceiptEntity, Long> {

    boolean existsByReceiptNumberIgnoreCase(String receiptNumber);

    List<SupplyReceiptEntity> findBySupply_IdOrderByReceivedOnDesc(
            Long supplyId
    );

    Optional<SupplyReceiptEntity> findByIdAndSupply_Id(
            Long receiptId,
            Long supplyId
    );
}