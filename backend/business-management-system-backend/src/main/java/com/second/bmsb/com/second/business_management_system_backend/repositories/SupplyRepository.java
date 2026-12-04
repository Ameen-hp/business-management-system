package com.second.bmsb.com.second.business_management_system_backend.repositories;

import com.second.bmsb.com.second.business_management_system_backend.entities.SupplyEntity;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface SupplyRepository
        extends JpaRepository<SupplyEntity, Long> {

    boolean existsBySupplyNumberIgnoreCase(String supplyNumber);

    List<SupplyEntity> findAllByOrderByCreatedOnDesc();

    @EntityGraph(attributePaths = {
        "supplier",
        "supplyItems",
        "supplyItems.product"
    })
    @Query("SELECT s FROM SupplyEntity s WHERE s.id = :id")
    Optional<SupplyEntity> findWithDetailsById(@Param("id") Long id);
    
    
    @EntityGraph(attributePaths = {
    	    "supplier",
    	    "supplyItems",
    	    "supplyItems.product"
    	})
    	@Query("SELECT s FROM SupplyEntity s ORDER BY s.createdOn DESC")
    	List<SupplyEntity> findAllWithDetails();
}