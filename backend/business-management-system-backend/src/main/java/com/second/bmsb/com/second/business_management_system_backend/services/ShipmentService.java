
package com.second.bmsb.com.second.business_management_system_backend.services;

import com.second.bmsb.com.second.business_management_system_backend.dtos.EligibleShipmentOrderResponse;

import com.second.bmsb.com.second.business_management_system_backend.dtos.ShipmentRequest;
import com.second.bmsb.com.second.business_management_system_backend.dtos.ShipmentResponse;
import com.second.bmsb.com.second.business_management_system_backend.dtos.ShipmentStatusRequest;
import com.second.bmsb.com.second.business_management_system_backend.entities.OrderEntity;
import com.second.bmsb.com.second.business_management_system_backend.entities.ShipmentEntity;
import com.second.bmsb.com.second.business_management_system_backend.repositories.OrderRepository;
import com.second.bmsb.com.second.business_management_system_backend.repositories.ShipmentRepository;
import java.util.Base64;
import java.util.Map;	
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

import com.second.bmsb.com.second.business_management_system_backend.entities.OrderItemEntity;
import com.second.bmsb.com.second.business_management_system_backend.entities.ProductEntity;
import com.second.bmsb.com.second.business_management_system_backend.dtos.EligibleShipmentOrderItemResponse;
import com.second.bmsb.com.second.business_management_system_backend.repositories.ProductRepository;	
import jakarta.transaction.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
public class ShipmentService {

    private static final Set<String> VALID_STATUSES = Set.of(
        "Preparing",
        "Ready to Dispatch",
        "Dispatched",
        "In Transit",
        "Out for Delivery",
        "Delivered",
        "Delivery Failed",
        "Returned"
    );

    private final ShipmentRepository shipmentRepository;
    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;

    public ShipmentService(
            ShipmentRepository shipmentRepository,
            OrderRepository orderRepository,
            ProductRepository productRepository
            ) {
        this.shipmentRepository = shipmentRepository;
        this.orderRepository = orderRepository;
        this.productRepository = productRepository;
        
    }

    
    @Transactional
    public ShipmentResponse createShipment(ShipmentRequest request) {

        if (request == null || request.orderId() == null) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Please select an order."
            );
        }

        OrderEntity order = orderRepository.findById(request.orderId())
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Order not found."
            ));

        // Only Processing orders can be shipped.
        if (order.getStatus() != OrderEntity.OrderStatus.Processing) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Only Processing orders can be shipped."
            );
        }

        if (shipmentRepository.existsByOrder_Id(order.getId())) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "A shipment already exists for this order."
            );
        }

        validateRequest(request);

        ShipmentEntity shipment = new ShipmentEntity();

        shipment.setShipmentNumber(
            "SHP-" + UUID.randomUUID()
                .toString()
                .substring(0, 8)
                .toUpperCase()
        );

        shipment.setOrder(order);
        shipment.setDeliveryAddress(request.deliveryAddress().trim());
        shipment.setCourier(request.courier().trim());
        shipment.setTrackingNumber(normalize(request.trackingNumber()));
        shipment.setShipmentDate(request.shipmentDate());
        shipment.setExpectedDelivery(request.expectedDelivery());
        shipment.setPackageCount(request.packageCount());
        shipment.setWeight(request.weight());
        shipment.setNotes(normalize(request.notes()));
        shipment.setStatus("Preparing");

        ShipmentEntity saved = shipmentRepository.save(shipment);

        return toResponse(saved);
    }

@Transactional
public List<EligibleShipmentOrderResponse> getEligibleOrders() {

    List<OrderEntity> eligibleOrders = orderRepository.findAll()
        .stream()
        .filter(order ->
            order.getStatus() == OrderEntity.OrderStatus.Processing
        )
        .filter(order ->
            !shipmentRepository.existsByOrder_Id(order.getId())
        )
        .toList();

    Set<Long> productIds = eligibleOrders.stream()
        .flatMap(order -> order.getItems().stream())
        .map(OrderItemEntity::getProductId)
        .collect(Collectors.toSet());

    Map<Long, ProductEntity> products = productRepository.findAllById(productIds)
        .stream()
        .collect(Collectors.toMap(
            ProductEntity::getId,
            Function.identity()
        ));

    return eligibleOrders.stream()
        .map(order -> {

            List<EligibleShipmentOrderItemResponse> items =
                order.getItems().stream()
                    .map(item -> {

                        ProductEntity product = products.get(item.getProductId());

                        String productImage = null;
                        String contentType = null;

                        if (product != null && product.getProductImage() != null) {

                            contentType = product.getProductImageContentType();

                            if (contentType != null && !contentType.isBlank()) {
                                productImage = "data:" + contentType
                                    + ";base64,"
                                    + Base64.getEncoder().encodeToString(
                                        product.getProductImage()
                                    );
                            }
                        }

                        return new EligibleShipmentOrderItemResponse(
                            item.getProductId(),
                            item.getProductName(),
                            item.getLegalId(),
                            item.getQuantity(),
                            item.getUnitPrice(),
                            item.getLineTotal(),
                            productImage,
                            contentType
                        );
                    })
                    .toList();

            return new EligibleShipmentOrderResponse(
                order.getId(),
                order.getOrderNumber(),
                order.getCustomerId(),
                order.getStatus().name(),
                order.getTotalAmount(),
                order.getOrderDate(),
                items
            );
        })
        .toList();
}
    @Transactional
    public ShipmentResponse updateStatus(
            Long shipmentId,
            ShipmentStatusRequest request) {

        ShipmentEntity shipment = shipmentRepository.findById(shipmentId)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Shipment not found."
            ));

        if (request == null
                || request.status() == null
                || !VALID_STATUSES.contains(request.status())) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Invalid shipment status."
            );
        }

        shipment.setStatus(request.status());

        // Shipment status is updated independently.
        // Order status and inventory are not changed here.
        return toResponse(shipmentRepository.save(shipment));
    }

    private void validateRequest(ShipmentRequest request) {

        if (request.deliveryAddress() == null
                || request.deliveryAddress().isBlank()) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Delivery address is required."
            );
        }

        if (request.courier() == null
                || request.courier().isBlank()) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Courier is required."
            );
        }

        if (request.shipmentDate() == null
                || request.expectedDelivery() == null) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Shipment dates are required."
            );
        }

        if (request.expectedDelivery().isBefore(request.shipmentDate())) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Expected delivery cannot be before shipment date."
            );
        }

        if (request.packageCount() == null || request.packageCount() < 1) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Package count must be at least 1."
            );
        }

        if (request.weight() == null
                || request.weight().signum() <= 0) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Weight must be greater than zero."
            );
        }
    }
    
    @Transactional
    public List<ShipmentResponse> getAllShipments() {

        return shipmentRepository.findAll()
            .stream()
            .map(this::toResponse)
            .toList();
    }

    private String normalize(String value) {
        return value == null || value.isBlank()
            ? null
            : value.trim();
    }

    private ShipmentResponse toResponse(ShipmentEntity shipment) {

        OrderEntity order = shipment.getOrder();

        return new ShipmentResponse(
            shipment.getId(),
            shipment.getShipmentNumber(),
            order.getId(),
            order.getOrderNumber(),
            order.getCustomerId(),
            shipment.getDeliveryAddress(),
            shipment.getCourier(),
            shipment.getTrackingNumber(),
            shipment.getShipmentDate(),
            shipment.getExpectedDelivery(),
            shipment.getPackageCount(),
            shipment.getWeight(),
            shipment.getStatus(),
            shipment.getNotes()
        );
    }
    
    
    @Transactional
    public List<ShipmentResponse> getCustomerShipments(Long customerId) {

        if (customerId == null) {
            throw new ResponseStatusException(
                HttpStatus.UNAUTHORIZED,
                "Customer authentication required."
            );
        }

        return shipmentRepository
            .findByOrder_CustomerIdOrderByCreatedOnDesc(customerId)
            .stream()
            .map(this::toResponse)
            .toList();
    }
}
