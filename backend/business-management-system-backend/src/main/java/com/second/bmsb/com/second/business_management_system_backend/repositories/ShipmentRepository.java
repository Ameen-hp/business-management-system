
package com.second.bmsb.com.second.business_management_system_backend.repositories;

import com.second.bmsb.com.second.business_management_system_backend.entities.ShipmentEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ShipmentRepository
        extends JpaRepository<ShipmentEntity, Long> {

    List<ShipmentEntity> findAllByOrderByIdDesc();

    boolean existsByOrder_Id(Long orderId);
}
