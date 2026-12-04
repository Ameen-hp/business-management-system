
package com.second.bmsb.com.second.business_management_system_backend.repositories;

import com.second.bmsb.com.second.business_management_system_backend.entities.SupplierEntity;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SupplierRepository
        extends JpaRepository<SupplierEntity, Long> {

    boolean existsBySupplierCodeIgnoreCase(String supplierCode);

    boolean existsBySupplierCodeIgnoreCaseAndIdNot(
            String supplierCode,
            Long id
    );

    List<SupplierEntity> findAllByOrderByCreatedOnDesc();

    Optional<SupplierEntity> findBySupplierCodeIgnoreCase(
            String supplierCode
    );
}
