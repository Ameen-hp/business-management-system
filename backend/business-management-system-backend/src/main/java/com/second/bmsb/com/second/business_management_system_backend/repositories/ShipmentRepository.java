package com.second.bmsb.com.second.business_management_system_backend.repositories;

import com.second.bmsb.com.second.business_management_system_backend.entities.ShipmentEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ShipmentRepository
        extends JpaRepository<ShipmentEntity, Long> {

    List<ShipmentEntity> findAllByOrderByIdDesc();

    boolean existsByOrder_Id(Long orderId);

    Optional<ShipmentEntity> findByOrder_Id(Long orderId);
    List<ShipmentEntity> findAllByOrder_CustomerIdOrderByIdDesc(Long customerId);
    List<ShipmentEntity> findByOrder_CustomerIdOrderByCreatedOnDesc(Long customerId);
}