package com.second.bmsb.com.second.business_management_system_backend.repositories;

import com.second.bmsb.com.second.business_management_system_backend.entities.SupplyItemEntity;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface SupplyItemRepository
        extends JpaRepository<SupplyItemEntity, Long> {

    List<SupplyItemEntity> findBySupply_IdOrderByIdAsc(Long supplyId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT si
        FROM SupplyItemEntity si
        WHERE si.id = :id
    """)
    Optional<SupplyItemEntity> findByIdForUpdate(@Param("id") Long id);
}