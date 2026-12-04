
package com.second.bmsb.com.second.business_management_system_backend.services;

import com.second.bmsb.com.second.business_management_system_backend.dtos.SupplyItemRequestDto;
import com.second.bmsb.com.second.business_management_system_backend.dtos.SupplyItemResponseDto;
import com.second.bmsb.com.second.business_management_system_backend.dtos.SupplyRequestDto;
import com.second.bmsb.com.second.business_management_system_backend.dtos.SupplyResponseDto;

import com.second.bmsb.com.second.business_management_system_backend.entities.InventoryEntity;
import com.second.bmsb.com.second.business_management_system_backend.entities.ProductEntity;
import com.second.bmsb.com.second.business_management_system_backend.entities.StockMovementEntity;
import com.second.bmsb.com.second.business_management_system_backend.entities.SupplierEntity;
import com.second.bmsb.com.second.business_management_system_backend.entities.SupplyEntity;
import com.second.bmsb.com.second.business_management_system_backend.entities.SupplyItemEntity;

import com.second.bmsb.com.second.business_management_system_backend.repositories.InventoryRepository;
import com.second.bmsb.com.second.business_management_system_backend.repositories.ProductRepository;
import com.second.bmsb.com.second.business_management_system_backend.repositories.StockMovementRepository;
import com.second.bmsb.com.second.business_management_system_backend.repositories.SupplierRepository;
import com.second.bmsb.com.second.business_management_system_backend.repositories.SupplyRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Service
public class SupplyService {

    private static final String ORDERED = "ORDERED";
    private static final String RECEIVED = "RECEIVED";
    private static final String CANCELLED = "CANCELLED";
    private static final String SUPPLY_RECEIPT = "SUPPLY_RECEIPT";

    private final SupplyRepository supplyRepository;
    private final SupplierRepository supplierRepository;
    private final ProductRepository productRepository;
    private final InventoryRepository inventoryRepository;
    private final StockMovementRepository stockMovementRepository;

    public SupplyService(
            SupplyRepository supplyRepository,
            SupplierRepository supplierRepository,
            ProductRepository productRepository,
            InventoryRepository inventoryRepository,
            StockMovementRepository stockMovementRepository) {

        this.supplyRepository = supplyRepository;
        this.supplierRepository = supplierRepository;
        this.productRepository = productRepository;
        this.inventoryRepository = inventoryRepository;
        this.stockMovementRepository = stockMovementRepository;
    }

    // Create supply directly as ORDERED
    @Transactional
    public SupplyResponseDto createSupply(SupplyRequestDto request) {

        String supplyNumber = normalizeSupplyNumber(
                request.getSupplyNumber()
        );

        if (supplyRepository.existsBySupplyNumberIgnoreCase(supplyNumber)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Supply number already exists"
            );
        }

        SupplierEntity supplier = findSupplier(request.getSupplierId());
        validateActiveSupplier(supplier);

        SupplyEntity supply = new SupplyEntity();

        supply.setSupplyNumber(supplyNumber);
        supply.setSupplier(supplier);
        supply.setStatus(ORDERED);
        supply.setOrderedOn(LocalDate.now());
        supply.setExpectedDeliveryDate(request.getExpectedDeliveryDate());
        supply.setNotes(normalizeOptional(request.getNotes()));

        addSupplyItems(supply, request.getItems());

        return mapSupply(supplyRepository.save(supply));
    }

    // Get all supplies
    @Transactional(readOnly = true)
    public List<SupplyResponseDto> getAllSupplies() {

        return supplyRepository.findAllWithDetails()
                .stream()
                .map(this::mapSupply)
                .toList();
    }

    // Get supply by ID
    @Transactional(readOnly = true)
    public SupplyResponseDto getSupplyById(Long id) {

        SupplyEntity supply = findSupplyWithDetails(id);

        return mapSupply(supply);
    }

    // Cancel ordered supply
    @Transactional
    public SupplyResponseDto cancelSupply(Long id) {

        SupplyEntity supply = findSupplyWithDetails(id);

        if (!ORDERED.equalsIgnoreCase(supply.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only ordered supplies can be cancelled"
            );
        }

        supply.setStatus(CANCELLED);

        return mapSupply(supplyRepository.save(supply));
    }

    // Receive all ordered products in full
    @Transactional(rollbackFor = Exception.class)
    public SupplyResponseDto receiveSupply(Long id) {

        SupplyEntity supply = findSupplyWithDetails(id);

        if (!ORDERED.equalsIgnoreCase(supply.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only ordered supplies can be received"
            );
        }

        if (supply.getSupplyItems() == null
                || supply.getSupplyItems().isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Supply has no products to receive"
            );
        }

        for (SupplyItemEntity supplyItem : supply.getSupplyItems()) {

            ProductEntity product = supplyItem.getProduct();

            int receivedQuantity = supplyItem.getOrderedQuantity();

            InventoryEntity inventory = inventoryRepository
                    .findByProductIdForUpdate(product.getId())
                    .orElse(null);

            int quantityBefore;
            int quantityAfter;

            if (inventory == null) {

                inventory = new InventoryEntity();

                inventory.setProduct(product);
                inventory.setQuantity(receivedQuantity);
                inventory.setReorderLevel(0);
                inventory.setUnitCost(supplyItem.getUnitCost());

                quantityBefore = 0;
                quantityAfter = receivedQuantity;

                inventoryRepository.save(inventory);

            } else {

                quantityBefore = inventory.getQuantity();

                quantityAfter = Math.addExact(
                        quantityBefore,
                        receivedQuantity
                );

                BigDecimal oldStockValue = inventory.getUnitCost()
                        .multiply(BigDecimal.valueOf(quantityBefore));

                BigDecimal receivedStockValue = supplyItem.getUnitCost()
                        .multiply(BigDecimal.valueOf(receivedQuantity));

                BigDecimal newUnitCost = oldStockValue
                        .add(receivedStockValue)
                        .divide(
                                BigDecimal.valueOf(quantityAfter),
                                2,
                                RoundingMode.HALF_UP
                        );

                inventory.setQuantity(quantityAfter);
                inventory.setUnitCost(newUnitCost);

                inventoryRepository.save(inventory);
            }

            // Mark the complete ordered quantity as received
            supplyItem.setReceivedQuantity(receivedQuantity);

            // Record stock movement
            StockMovementEntity movement = new StockMovementEntity();

            movement.setProduct(product);
            movement.setMovementType(SUPPLY_RECEIPT);
            movement.setQuantity(receivedQuantity);
            movement.setQuantityBefore(quantityBefore);
            movement.setQuantityAfter(quantityAfter);
            movement.setReason(
                    "Supply receipt: " + supply.getSupplyNumber()
            );

            stockMovementRepository.save(movement);
        }

        // All supply items have been received in full
        supply.setStatus(RECEIVED);

        return mapSupply(supplyRepository.save(supply));
    }

    // Add supply items
    private void addSupplyItems(
            SupplyEntity supply,
            List<SupplyItemRequestDto> requests) {

        if (requests == null || requests.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "At least one product is required"
            );
        }

        Set<Long> productIds = new HashSet<>();

        for (SupplyItemRequestDto request : requests) {

            if (request.getProductId() == null
                    || !productIds.add(request.getProductId())) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "A product can only be added once to a supply"
                );
            }

            ProductEntity product = productRepository.findById(
                    request.getProductId()
            ).orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Product not found with ID: " + request.getProductId()
            ));

            if (request.getOrderedQuantity() == null
                    || request.getOrderedQuantity() <= 0) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Ordered quantity must be greater than zero"
                );
            }

            if (request.getUnitCost() == null
                    || request.getUnitCost().signum() < 0) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Unit cost cannot be negative"
                );
            }

            SupplyItemEntity item = new SupplyItemEntity();

            item.setSupply(supply);
            item.setProduct(product);
            item.setOrderedQuantity(request.getOrderedQuantity());
            item.setReceivedQuantity(0);
            item.setUnitCost(request.getUnitCost());
            item.setNotes(normalizeOptional(request.getNotes()));

            supply.getSupplyItems().add(item);
        }
    }

    // Find supplier
    private SupplierEntity findSupplier(Long supplierId) {

        return supplierRepository.findById(supplierId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Supplier not found with ID: " + supplierId
                ));
    }

    // Validate supplier status
    private void validateActiveSupplier(SupplierEntity supplier) {

        if (!"Active".equalsIgnoreCase(supplier.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Cannot create a supply for an inactive supplier"
            );
        }
    }

    // Find supply
    private SupplyEntity findSupplyWithDetails(Long id) {

        return supplyRepository.findWithDetailsById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Supply not found with ID: " + id
                ));
    }

    // Normalize supply number
    private String normalizeSupplyNumber(String value) {

        if (value == null || value.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Supply number is required"
            );
        }

        return value.trim().toUpperCase(Locale.ROOT);
    }

    // Normalize optional fields
    private String normalizeOptional(String value) {

        if (value == null || value.isBlank()) {
            return null;
        }

        return value.trim();
    }

    // Map supply response
    private SupplyResponseDto mapSupply(SupplyEntity supply) {

        SupplyResponseDto dto = new SupplyResponseDto();

        dto.setId(supply.getId());
        dto.setSupplyNumber(supply.getSupplyNumber());
        dto.setSupplierId(supply.getSupplier().getId());
        dto.setSupplierCode(supply.getSupplier().getSupplierCode());
        dto.setSupplierName(supply.getSupplier().getSupplierName());
        dto.setStatus(supply.getStatus());
        dto.setOrderedOn(supply.getOrderedOn());
        dto.setExpectedDeliveryDate(supply.getExpectedDeliveryDate());
        dto.setNotes(supply.getNotes());

        int totalOrdered = 0;
        int totalReceived = 0;

        List<SupplyItemResponseDto> items = supply.getSupplyItems()
                .stream()
                .map(this::mapSupplyItem)
                .toList();

        for (SupplyItemEntity item : supply.getSupplyItems()) {

            totalOrdered = Math.addExact(
                    totalOrdered,
                    item.getOrderedQuantity()
            );

            totalReceived = Math.addExact(
                    totalReceived,
                    item.getReceivedQuantity()
            );
        }

        dto.setTotalOrderedQuantity(totalOrdered);
        dto.setTotalReceivedQuantity(totalReceived);
        dto.setTotalRemainingQuantity(totalOrdered - totalReceived);
        dto.setItems(items);
        dto.setCreatedOn(supply.getCreatedOn());
        dto.setUpdatedOn(supply.getUpdatedOn());

        return dto;
    }

    // Map supply item response
    private SupplyItemResponseDto mapSupplyItem(SupplyItemEntity item) {

        SupplyItemResponseDto dto = new SupplyItemResponseDto();

        dto.setId(item.getId());
        dto.setProductId(item.getProduct().getId());
        dto.setProductName(item.getProduct().getName());
        dto.setlegalId(item.getProduct().getLegalId());
        dto.setOrderedQuantity(item.getOrderedQuantity());
        dto.setReceivedQuantity(item.getReceivedQuantity());

        dto.setRemainingQuantity(
                item.getOrderedQuantity() - item.getReceivedQuantity()
        );

        dto.setUnitCost(item.getUnitCost());
        dto.setNotes(item.getNotes());

        return dto;
    }
}
