
package com.second.bmsb.com.second.business_management_system_backend.repositories;

import com.second.bmsb.com.second.business_management_system_backend.entities.InvoiceEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface InvoiceRepository
        extends JpaRepository<InvoiceEntity, Long> {

    Optional<InvoiceEntity> findByOrder_Id(Long orderId);

    List<InvoiceEntity> findAllByOrder_CustomerId(Long customerId);
}
