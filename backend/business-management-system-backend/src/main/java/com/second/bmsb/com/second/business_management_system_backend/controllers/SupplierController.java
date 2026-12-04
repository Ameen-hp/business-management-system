
package com.second.bmsb.com.second.business_management_system_backend.controllers;

import com.second.bmsb.com.second.business_management_system_backend.dtos.SupplierRequestDto;
import com.second.bmsb.com.second.business_management_system_backend.dtos.SupplierResponseDto;
import com.second.bmsb.com.second.business_management_system_backend.services.SupplierService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/suppliers")
public class SupplierController {

    private final SupplierService supplierService;

    public SupplierController(SupplierService supplierService) {
        this.supplierService = supplierService;
    }

    // Create supplier
    @PostMapping
    public ResponseEntity<SupplierResponseDto> createSupplier(
            @Valid @RequestBody SupplierRequestDto request) {

        SupplierResponseDto response =
                supplierService.createSupplier(request);

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // Get all suppliers
    @GetMapping
    public ResponseEntity<List<SupplierResponseDto>> getAllSuppliers() {

        return ResponseEntity.ok(
                supplierService.getAllSuppliers()
        );
    }

    // Get supplier by ID
    @GetMapping("/{id}")
    public ResponseEntity<SupplierResponseDto> getSupplierById(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                supplierService.getSupplierById(id)
        );
    }

    // Update supplier
    @PutMapping("/update/{id}")
    public ResponseEntity<SupplierResponseDto> updateSupplier(
            @PathVariable Long id,
            @Valid @RequestBody SupplierRequestDto request) {

        return ResponseEntity.ok(
                supplierService.updateSupplier(id, request)
        );
    }

    // Activate or deactivate supplier
    @PatchMapping("/{id}/status")
    public ResponseEntity<SupplierResponseDto> updateSupplierStatus(
            @PathVariable Long id,
            @RequestParam String status) {

        return ResponseEntity.ok(
                supplierService.updateSupplierStatus(id, status)
        );
    }
}
