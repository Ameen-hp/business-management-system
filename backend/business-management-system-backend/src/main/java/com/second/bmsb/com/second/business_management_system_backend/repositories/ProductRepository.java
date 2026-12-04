package com.second.bmsb.com.second.business_management_system_backend.repositories;

import com.second.bmsb.com.second.business_management_system_backend.entities.CategoryEntity;
import com.second.bmsb.com.second.business_management_system_backend.entities.ProductEntity;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface ProductRepository extends JpaRepository<ProductEntity, Long> {

	boolean existsByLegalIdIgnoreCase(String legalId);
	boolean existsByLegalIdIgnoreCaseAndIdNot(String legalId, Long id);
    List<ProductEntity> findByCategory(CategoryEntity category);

    long countByCategory(CategoryEntity category);

    Optional<ProductEntity> findByLegalId(String legalId);
}