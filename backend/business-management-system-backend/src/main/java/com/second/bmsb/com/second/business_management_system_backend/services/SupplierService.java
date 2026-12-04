
package com.second.bmsb.com.second.business_management_system_backend.services;

import com.second.bmsb.com.second.business_management_system_backend.dtos.SupplierRequestDto;
import com.second.bmsb.com.second.business_management_system_backend.dtos.SupplierResponseDto;
import com.second.bmsb.com.second.business_management_system_backend.entities.SupplierEntity;
import com.second.bmsb.com.second.business_management_system_backend.repositories.SupplierRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Locale;

@Service
public class SupplierService {

    private final SupplierRepository supplierRepository;

    public SupplierService(SupplierRepository supplierRepository) {
        this.supplierRepository = supplierRepository;
    }

    // Create supplier
    @Transactional
    public SupplierResponseDto createSupplier(SupplierRequestDto request) {

        String supplierCode = request.getSupplierCode()
                .trim()
                .toUpperCase(Locale.ROOT);

        if (supplierRepository.existsBySupplierCodeIgnoreCase(supplierCode)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Supplier code already exists"
            );
        }

        SupplierEntity supplier = new SupplierEntity();

        supplier.setSupplierCode(supplierCode);
        supplier.setSupplierName(request.getSupplierName().trim());
        supplier.setEmail(normalizeOptional(request.getEmail()));
        supplier.setPhone(normalizeOptional(request.getPhone()));
        supplier.setAddress(normalizeOptional(request.getAddress()));
        supplier.setContactPerson(normalizeOptional(request.getContactPerson()));
        supplier.setStatus("Active");

        return mapSupplier(supplierRepository.save(supplier));
    }

    // Get all suppliers
    @Transactional(readOnly = true)
    public List<SupplierResponseDto> getAllSuppliers() {

        return supplierRepository.findAllByOrderByCreatedOnDesc()
                .stream()
                .map(this::mapSupplier)
                .toList();
    }

    // Get supplier by ID
    @Transactional(readOnly = true)
    public SupplierResponseDto getSupplierById(Long id) {

        SupplierEntity supplier = findSupplier(id);

        return mapSupplier(supplier);
    }

    // Update supplier
    @Transactional
    public SupplierResponseDto updateSupplier(
            Long id,
            SupplierRequestDto request) {

        SupplierEntity supplier = findSupplier(id);

        String supplierCode = request.getSupplierCode()
                .trim()
                .toUpperCase(Locale.ROOT);

        if (supplierRepository.existsBySupplierCodeIgnoreCaseAndIdNot(
                supplierCode, id)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Supplier code already exists"
            );
        }

        supplier.setSupplierCode(supplierCode);
        supplier.setSupplierName(request.getSupplierName().trim());
        supplier.setEmail(normalizeOptional(request.getEmail()));
        supplier.setPhone(normalizeOptional(request.getPhone()));
        supplier.setAddress(normalizeOptional(request.getAddress()));
        supplier.setContactPerson(normalizeOptional(request.getContactPerson()));

        return mapSupplier(supplierRepository.save(supplier));
    }

    // Activate or deactivate supplier
    @Transactional
    public SupplierResponseDto updateSupplierStatus(
            Long id,
            String status) {

        SupplierEntity supplier = findSupplier(id);

        if (status == null ||
                (!status.equalsIgnoreCase("Active") &&
                 !status.equalsIgnoreCase("Inactive"))) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Supplier status must be Active or Inactive"
            );
        }

        supplier.setStatus(
                status.equalsIgnoreCase("Active") ? "Active" : "Inactive"
        );

        return mapSupplier(supplierRepository.save(supplier));
    }

    private SupplierEntity findSupplier(Long id) {

        return supplierRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Supplier not found with ID: " + id
                ));
    }

    private String normalizeOptional(String value) {

        if (value == null || value.isBlank()) {
            return null;
        }

        return value.trim();
    }

    private SupplierResponseDto mapSupplier(SupplierEntity supplier) {

        SupplierResponseDto dto = new SupplierResponseDto();

        dto.setId(supplier.getId());
        dto.setSupplierCode(supplier.getSupplierCode());
        dto.setSupplierName(supplier.getSupplierName());
        dto.setEmail(supplier.getEmail());
        dto.setPhone(supplier.getPhone());
        dto.setAddress(supplier.getAddress());
        dto.setContactPerson(supplier.getContactPerson());
        dto.setStatus(supplier.getStatus());
        dto.setCreatedOn(supplier.getCreatedOn());
        dto.setUpdatedOn(supplier.getUpdatedOn());

        return dto;
    }
}
