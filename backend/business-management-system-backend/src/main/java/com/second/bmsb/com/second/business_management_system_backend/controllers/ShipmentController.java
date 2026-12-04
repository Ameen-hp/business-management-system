
package com.second.bmsb.com.second.business_management_system_backend.controllers;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import com.second.bmsb.com.second.business_management_system_backend.dtos.*;
import com.second.bmsb.com.second.business_management_system_backend.entities.CustomerEntity;
import com.second.bmsb.com.second.business_management_system_backend.services.ShipmentService;
import org.springframework.security.core.Authentication;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/v1/shipments")
public class ShipmentController {

    private final ShipmentService shipmentService;

    public ShipmentController(ShipmentService shipmentService) {
        this.shipmentService = shipmentService;
    }

    @GetMapping
    public List<ShipmentResponse> getAllShipments() {
        return shipmentService.getAllShipments();
    }

    @GetMapping("/eligible-orders")
    public List<EligibleShipmentOrderResponse> getEligibleOrders() {
        return shipmentService.getEligibleOrders();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ShipmentResponse createShipment(
            @RequestBody ShipmentRequest request) {
        return shipmentService.createShipment(request);
    }

    @PutMapping("/{id}/status")
    public ShipmentResponse updateStatus(
            @PathVariable Long id,
            @RequestBody ShipmentStatusRequest request) {
        return shipmentService.updateStatus(id, request);
    }
    
    @GetMapping("/my-shipments")
    public ResponseEntity<List<ShipmentResponse>> getMyShipments(
            Authentication authentication) {

        if (authentication == null) {
            throw new ResponseStatusException(
                HttpStatus.UNAUTHORIZED,
                "Customer authentication required."
            );
        }

        CustomerEntity customer = (CustomerEntity) authentication.getPrincipal();

        Long customerId = customer.getId();

        return ResponseEntity.ok(
            shipmentService.getCustomerShipments(customerId)
        );
    }
}
