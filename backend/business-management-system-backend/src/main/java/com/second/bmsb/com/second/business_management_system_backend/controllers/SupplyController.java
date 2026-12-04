
package com.second.bmsb.com.second.business_management_system_backend.controllers;

import com.second.bmsb.com.second.business_management_system_backend.dtos.SupplyRequestDto;
import com.second.bmsb.com.second.business_management_system_backend.dtos.SupplyResponseDto;
import com.second.bmsb.com.second.business_management_system_backend.services.SupplyService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/supplies")
public class SupplyController {

    private final SupplyService supplyService;

    public SupplyController(SupplyService supplyService) {
        this.supplyService = supplyService;
    }

    // Create supply directly as ORDERED
    @PostMapping
    public ResponseEntity<SupplyResponseDto> createSupply(
            @Valid @RequestBody SupplyRequestDto request) {

        SupplyResponseDto response = supplyService.createSupply(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    // Get all supplies
    @GetMapping
    public ResponseEntity<List<SupplyResponseDto>> getAllSupplies() {

        return ResponseEntity.ok(
                supplyService.getAllSupplies()
        );
    }

    // Get supply by ID
    @GetMapping("/{id}")
    public ResponseEntity<SupplyResponseDto> getSupplyById(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                supplyService.getSupplyById(id)
        );
    }

    // Cancel ordered supply
    @PostMapping("/{id}/cancel")
    public ResponseEntity<SupplyResponseDto> cancelSupply(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                supplyService.cancelSupply(id)
        );
    }

    // Receive all ordered products in full
    @PostMapping("/{id}/receive")
    public ResponseEntity<SupplyResponseDto> receiveSupply(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                supplyService.receiveSupply(id)
        );
    }
}
