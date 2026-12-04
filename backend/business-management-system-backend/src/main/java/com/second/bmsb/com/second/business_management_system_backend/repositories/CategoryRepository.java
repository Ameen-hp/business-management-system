
package com.second.bmsb.com.second.business_management_system_backend.repositories;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.second.bmsb.com.second.business_management_system_backend.entities.CategoryEntity;

public interface CategoryRepository extends JpaRepository<CategoryEntity, Long> {

    boolean existsByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCaseAndIdNot(String name, Long id);

    Optional<CategoryEntity> findByNameIgnoreCase(String name);
}
