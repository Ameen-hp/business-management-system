package com.second.bmsb.com.second.business_management_system_backend.services;

import com.second.bmsb.com.second.business_management_system_backend.dtos.OrderItemRequestDto;
import com.second.bmsb.com.second.business_management_system_backend.dtos.OrderItemResponseDto;
import com.second.bmsb.com.second.business_management_system_backend.dtos.OrderRequestDto;
import com.second.bmsb.com.second.business_management_system_backend.dtos.OrderResponseDto;
import com.second.bmsb.com.second.business_management_system_backend.entities.CustomerEntity;
import com.second.bmsb.com.second.business_management_system_backend.entities.InventoryEntity;
import com.second.bmsb.com.second.business_management_system_backend.entities.OrderEntity;
import com.second.bmsb.com.second.business_management_system_backend.entities.OrderEntity.OrderStatus;
import com.second.bmsb.com.second.business_management_system_backend.entities.OrderItemEntity;
import com.second.bmsb.com.second.business_management_system_backend.entities.ProductEntity;
import com.second.bmsb.com.second.business_management_system_backend.entities.StockMovementEntity;
import com.second.bmsb.com.second.business_management_system_backend.repositories.CustomerRepository;
import com.second.bmsb.com.second.business_management_system_backend.repositories.InventoryRepository;
import com.second.bmsb.com.second.business_management_system_backend.repositories.OrderRepository;
import com.second.bmsb.com.second.business_management_system_backend.repositories.ProductRepository;
import com.second.bmsb.com.second.business_management_system_backend.repositories.StockMovementRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
public class OrderService {

    private final OrderRepository orderRepository;
    private final CustomerRepository customerRepository;
    private final ProductRepository productRepository;
    private final InventoryRepository inventoryRepository;
    private final StockMovementRepository stockMovementRepository;
    private final InvoiceService invoiceService;

    public OrderService(
            OrderRepository orderRepository,
            CustomerRepository customerRepository,
            ProductRepository productRepository,
            InventoryRepository inventoryRepository,
            StockMovementRepository stockMovementRepository,
            InvoiceService invoiceService) {

        this.orderRepository = orderRepository;
        this.customerRepository = customerRepository;
        this.productRepository = productRepository;
        this.inventoryRepository = inventoryRepository;
        this.stockMovementRepository = stockMovementRepository;
        this.invoiceService = invoiceService;
    }

    // Create an order, deduct inventory, record SALE movements,
    // and generate an invoice.
    @Transactional
   
public OrderResponseDto createOrder(OrderRequestDto request) {

    System.out.println("\n========== CREATE ORDER STARTED ==========");

    System.out.println("DEBUG 1: Request received: " + request);

    System.out.println("DEBUG 2: Finding customer ID: " + request.customerId());

    CustomerEntity customer = customerRepository
            .findById(request.customerId())
            .orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Customer not found"));

    System.out.println("DEBUG 3: Customer found: "
            + customer.getFullName()
            + ", Email: " + customer.getEmail());

    if (request.items() == null || request.items().isEmpty()) {
        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "An order must contain at least one item");
    }

    System.out.println("DEBUG 4: Total requested items: "
            + request.items().size());

    OrderEntity order = new OrderEntity();

    System.out.println("DEBUG 5: Generating order number");

    order.setOrderNumber(generateOrderNumber());
    order.setCustomerId(customer.getId());
    order.setStatus(OrderStatus.Pending);

    System.out.println("DEBUG 6: Order initialized. Order number: "
            + order.getOrderNumber());

    BigDecimal total = BigDecimal.ZERO;
    Set<Long> productIds = new HashSet<>();

    for (OrderItemRequestDto requestItem : request.items()) {

        System.out.println("\n----- PROCESSING ORDER ITEM -----");

        System.out.println("DEBUG 7: Product ID: "
                + requestItem.productId()
                + ", Quantity: " + requestItem.quantity());

        if (requestItem.productId() == null
                || requestItem.quantity() == null
                || requestItem.quantity() <= 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Product ID and a positive quantity are required");
        }

        if (!productIds.add(requestItem.productId())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "A product can only appear once in an order. "
                            + "Combine duplicate quantities.");
        }

        System.out.println("DEBUG 8: Finding product ID: "
                + requestItem.productId());

        ProductEntity product = productRepository
                .findById(requestItem.productId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Product not found"));

        System.out.println("DEBUG 9: Product found: "
                + product.getName()
                
                + ", Status: " + product.getStatus()
                + ", Price: " + product.getPrice());

        if (!"Active".equalsIgnoreCase(product.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Product is inactive: " + product.getName());
        }

        if (product.getPrice() == null
                || product.getPrice().compareTo(BigDecimal.ZERO) < 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Product has an invalid price: " + product.getName());
        }

        System.out.println("DEBUG 10: Locking inventory for product ID: "
                + product.getId());

        InventoryEntity inventory = inventoryRepository
                .findByProductIdForUpdate(product.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Opening stock has not been recorded for product: "
                                + product.getName()));

        System.out.println("DEBUG 11: Inventory found. Physical quantity: "
                + inventory.getQuantity()
                + ", Reserved quantity: "
                + inventory.getReservedQuantity());

        int physicalStock = inventory.getQuantity();

        int reservedStock = inventory.getReservedQuantity() == null
                ? 0
                : inventory.getReservedQuantity();

        int availableStock = physicalStock - reservedStock;
        int quantity = requestItem.quantity();

        System.out.println("DEBUG 12: Available stock: "
                + availableStock
                + ", Requested quantity: " + quantity);

        if (availableStock < 0 || quantity > availableStock) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Insufficient available stock for " + product.getName()
                            + ". Available: " + Math.max(availableStock, 0)
                            + ", requested: " + quantity);
        }

        System.out.println("DEBUG 13: Reserving inventory");

        inventory.setReservedQuantity(
                Math.addExact(reservedStock, quantity));

        inventoryRepository.save(inventory);

        System.out.println("DEBUG 14: Inventory reservation saved. New reserved quantity: "
                + inventory.getReservedQuantity());

        System.out.println("DEBUG 15: Creating order item");

        OrderItemEntity item = new OrderItemEntity();

        item.setProductId(product.getId());
        item.setProductName(product.getName());
        String productLegalId = product.getLegalId();

        System.out.println("DEBUG Product Legal ID: " + productLegalId);

        if (productLegalId == null || productLegalId.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Legal ID is missing for product: " + product.getName()
            );
        }

        item.setLegalId(productLegalId);

        System.out.println("DEBUG OrderItem Legal ID: " + item.getLegalId());
       
        item.setQuantity(quantity);
        item.setUnitPrice(product.getPrice());

        BigDecimal lineTotal = product.getPrice()
                .multiply(BigDecimal.valueOf(quantity));

        item.setLineTotal(lineTotal);

        order.addItem(item);

        total = total.add(lineTotal);

        System.out.println("DEBUG 16: Order item created. Line total: "
                + lineTotal);
    }

    System.out.println("\nDEBUG 17: Setting order total: " + total);

    order.setTotalAmount(total);

    System.out.println("DEBUG 18: Saving order and order items to database");

    OrderEntity savedOrder = orderRepository.saveAndFlush(order);
    System.out.println("DEBUG 19: Order saved successfully. ID: "
            + savedOrder.getId()
            + ", Order number: " + savedOrder.getOrderNumber());

    // Generate invoice for the newly created order.
    System.out.println("DEBUG 19.1: Generating invoice...");

    invoiceService.createInvoiceForOrder(savedOrder.getId());

    System.out.println("DEBUG 19.2: Invoice generation completed.");
    
    System.out.println("DEBUG 19: Order saved successfully. ID: "
            + savedOrder.getId()
            + ", Order number: " + savedOrder.getOrderNumber());

    System.out.println("DEBUG 20: Preparing response DTO");

    OrderResponseDto response = toResponse(
            savedOrder,
            customer.getFullName(),
            customer.getEmail());

    System.out.println("DEBUG 21: Response DTO created successfully");

    System.out.println("========== CREATE ORDER COMPLETED ==========\n");

    return response;
}

    @Transactional(readOnly = true)
    public List<OrderResponseDto> getAllOrders() {

        return orderRepository.findAllByOrderByOrderDateDesc()
                .stream()
                .map(this::toResponseWithCustomer)
                .toList();
    }

    @Transactional(readOnly = true)
    public OrderResponseDto getOrderById(Long id) {

        OrderEntity order = orderRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Order not found"));

        return toResponseWithCustomer(order);
    }

    @Transactional(readOnly = true)
    public List<OrderResponseDto> getCustomerOrders(Long customerId) {

        if (!customerRepository.existsById(customerId)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Customer not found");
        }

        return orderRepository
                .findByCustomerIdOrderByOrderDateDesc(customerId)
                .stream()
                .map(this::toResponseWithCustomer)
                .toList();
    }

    // Update order status and restore stock if the order is cancelled.
    @Transactional
    public OrderResponseDto updateOrderStatus(
            Long id, OrderStatus newStatus) {

        if (newStatus == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Order status is required");
        }

        // Lock the order to prevent concurrent status changes.
        OrderEntity order = orderRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Order not found"));

        OrderStatus current = order.getStatus();

        if (!isAllowedTransition(current, newStatus)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Order cannot move from " + current + " to " + newStatus);
        }

        // Restore stock only when transitioning to Cancelled.
        if (current != OrderStatus.Cancelled
                && newStatus == OrderStatus.Cancelled) {

            if (current == OrderStatus.Pending) {
                releaseReservedStockForPendingOrder(order);
            } else {
                restoreStockForCancelledOrder(order);
            }
        }

        order.setStatus(newStatus);

        OrderEntity savedOrder = orderRepository.saveAndFlush(order);

        return toResponseWithCustomer(savedOrder);
    }

    // Restore inventory and record RETURN movements for a cancelled order.
    private void restoreStockForCancelledOrder(OrderEntity order) {

        for (OrderItemEntity item : order.getItems()) {

            InventoryEntity inventory = inventoryRepository
                    .findByProductIdForUpdate(item.getProductId())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.CONFLICT,
                            "Cannot restore stock: inventory is missing for product "
                                    + item.getProductName()));

            int before = inventory.getQuantity();
            int quantity = item.getQuantity();

            final int after;

            try {
                after = Math.addExact(before, quantity);
            } catch (ArithmeticException ex) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Stock quantity overflow for product: "
                                + item.getProductName());
            }

            inventory.setQuantity(after);
            inventoryRepository.save(inventory);

            StockMovementEntity movement = new StockMovementEntity();
            movement.setProduct(inventory.getProduct());
            movement.setMovementType("RETURN");
            movement.setQuantity(quantity);
            movement.setQuantityBefore(before);
            movement.setQuantityAfter(after);
            movement.setReason(
                    "Cancellation of order " + order.getOrderNumber());

            stockMovementRepository.save(movement);
        }
    }

    // Order transitions are independent of shipment transitions.
    private boolean isAllowedTransition(
            OrderStatus current,
            OrderStatus next) {

        if (current == null || next == null) {
            return false;
        }

        if (current == next) {
            return true;
        }

        return switch (current) {

            case Pending ->
                    next == OrderStatus.Confirmed
                            || next == OrderStatus.Cancelled;

            case Confirmed ->
                    next == OrderStatus.Processing
                            || next == OrderStatus.Cancelled;

            case Processing ->
                    next == OrderStatus.Shipped
                            || next == OrderStatus.Cancelled;

            case Shipped ->
                    next == OrderStatus.Completed;

            case Completed, Cancelled -> false;
        };
    }

    private String generateOrderNumber() {

        return "ORD-" + UUID.randomUUID()
                .toString()
                .replace("-", "")
                .substring(0, 12)
                .toUpperCase(Locale.ROOT);
    }

    private OrderResponseDto toResponseWithCustomer(OrderEntity order) {

        CustomerEntity customer = customerRepository
                .findById(order.getCustomerId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Order customer not found"));

        return toResponse(
                order,
                customer.getFullName(),
                customer.getEmail());
    }

    private OrderResponseDto toResponse(
            OrderEntity order,
            String customerName,
            String customerEmail) {

        List<OrderItemResponseDto> items = order.getItems()
                .stream()
                .map(item -> new OrderItemResponseDto(
                        item.getId(),
                        item.getProductId(),
                        item.getProductName(),
                        item.getLegalId(),
                        item.getQuantity(),
                        item.getUnitPrice(),
                        item.getLineTotal()))
                .toList();

        return new OrderResponseDto(
                order.getId(),
                order.getOrderNumber(),
                order.getCustomerId(),
                customerName,
                customerEmail,
                order.getOrderDate(),
                items,
                order.getStatus(),
                order.getTotalAmount());
    }
    

private void releaseReservedStockForPendingOrder(OrderEntity order) {

    for (OrderItemEntity item : order.getItems()) {

        InventoryEntity inventory = inventoryRepository
                .findByProductIdForUpdate(item.getProductId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Cannot release reservation: inventory is missing for "
                                + item.getProductName()));

        int reserved = inventory.getReservedQuantity() == null
                ? 0
                : inventory.getReservedQuantity();

        int quantity = item.getQuantity();

        if (reserved < quantity) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Reservation is missing or inconsistent for "
                            + item.getProductName());
        }

        inventory.setReservedQuantity(reserved - quantity);
        inventoryRepository.save(inventory);
    }
    
}
    

@Transactional
public void confirmPaidOrder(Long orderId) {

    // Lock the order to prevent concurrent confirmation.
    OrderEntity order = orderRepository.findByIdForUpdate(orderId)
            .orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Order not found"));

    // Do nothing if this order has already been confirmed.
    if (order.getStatus() == OrderStatus.Confirmed) {
        return;
    }

    if (order.getStatus() != OrderStatus.Pending) {
        throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Only a pending order can be confirmed after payment");
    }

    // Finalize each reserved item after successful payment.
    for (OrderItemEntity item : order.getItems()) {

        InventoryEntity inventory = inventoryRepository
                .findByProductIdForUpdate(item.getProductId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Inventory is missing for "
                                + item.getProductName()));

        int physicalStock = inventory.getQuantity();

        int reservedStock = inventory.getReservedQuantity() == null
                ? 0
                : inventory.getReservedQuantity();

        int quantity = item.getQuantity();

        if (quantity <= 0
                || physicalStock < quantity
                || reservedStock < quantity) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Insufficient or inconsistent inventory for "
                            + item.getProductName());
        }

        int quantityAfter = physicalStock - quantity;
        int reservedAfter = reservedStock - quantity;

        inventory.setQuantity(quantityAfter);
        inventory.setReservedQuantity(reservedAfter);
        inventoryRepository.save(inventory);

        // Record the physical stock deduction.
        StockMovementEntity movement = new StockMovementEntity();
        movement.setProduct(inventory.getProduct());
        movement.setMovementType("SALE");
        movement.setQuantity(quantity);
        movement.setQuantityBefore(physicalStock);
        movement.setQuantityAfter(quantityAfter);
        movement.setReason(
                "Paid order " + order.getOrderNumber());

        stockMovementRepository.save(movement);
    }

    // Confirm only after inventory finalization succeeds.
    order.setStatus(OrderStatus.Confirmed);
    orderRepository.saveAndFlush(order);
}



}