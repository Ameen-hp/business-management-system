
package com.second.bmsb.com.second.business_management_system_backend.services;

import com.second.bmsb.com.second.business_management_system_backend.dtos.InvoiceItemResponse;
import com.second.bmsb.com.second.business_management_system_backend.dtos.InvoiceResponse;
import com.second.bmsb.com.second.business_management_system_backend.entities.InvoiceEntity;
import com.second.bmsb.com.second.business_management_system_backend.entities.OrderEntity;
import com.second.bmsb.com.second.business_management_system_backend.entities.OrderItemEntity;
import com.second.bmsb.com.second.business_management_system_backend.repositories.InvoiceRepository;
import com.second.bmsb.com.second.business_management_system_backend.repositories.OrderRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Service
public class InvoiceService {

    private final InvoiceRepository invoiceRepository;
    private final OrderRepository orderRepository;

    public InvoiceService(
            InvoiceRepository invoiceRepository,
            OrderRepository orderRepository) {
        this.invoiceRepository = invoiceRepository;
        this.orderRepository = orderRepository;
    }

    // Called automatically when checkout creates an order.
@Transactional
public InvoiceResponse createInvoiceForOrder(Long orderId) {

    System.out.println(">>> GENERATING INVOICE FOR ORDER: " + orderId);

    var existing = invoiceRepository.findByOrder_Id(orderId);

    if (existing.isPresent()) {
        System.out.println(">>> INVOICE ALREADY EXISTS: "
                + existing.get().getInvoiceNumber());

        return mapToResponse(existing.get());
    }

    OrderEntity order = orderRepository.findById(orderId)
            .orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Order not found"));

    BigDecimal total = order.getItems().stream()
            .map(OrderItemEntity::getLineTotal)
            .reduce(BigDecimal.ZERO, BigDecimal::add);

    InvoiceEntity invoice = new InvoiceEntity();
    invoice.setOrder(order);
    invoice.setInvoiceNumber(
            "INV-" + UUID.randomUUID()
                    .toString()
                    .substring(0, 8)
                    .toUpperCase()
    );
    invoice.setIssueDate(LocalDate.now());
    invoice.setTotalAmount(total);
    invoice.setPaymentStatus("UNPAID");

    System.out.println(">>> SAVING INVOICE: "
            + invoice.getInvoiceNumber()
            + ", total: " + total);

    InvoiceEntity savedInvoice = invoiceRepository.saveAndFlush(invoice);

    System.out.println(">>> INVOICE SAVED WITH ID: "
            + savedInvoice.getId());

    return mapToResponse(savedInvoice);
}
    @Transactional(readOnly = true)
    public List<InvoiceResponse> getAllInvoices() {
        return invoiceRepository.findAll()
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<InvoiceResponse> getCustomerInvoices(Long customerId) {
        return invoiceRepository
                .findAllByOrder_CustomerId(customerId)
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public InvoiceResponse getInvoiceById(Long invoiceId) {
        InvoiceEntity invoice = invoiceRepository.findById(invoiceId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Invoice not found"));

        return mapToResponse(invoice);
    }

    private InvoiceResponse mapToResponse(InvoiceEntity invoice) {

        OrderEntity order = invoice.getOrder();

        List<InvoiceItemResponse> items = order.getItems()
                .stream()
                .map(item -> new InvoiceItemResponse(
                        item.getProductId(),
                        item.getProductName(),
                        item.getLegalId(),
                        item.getQuantity(),
                        item.getUnitPrice(),
                        item.getLineTotal()
                ))
                .toList();

        return new InvoiceResponse(
                invoice.getId(),
                invoice.getInvoiceNumber(),
                order.getId(),
                order.getCustomerId(),
                invoice.getIssueDate(),
                invoice.getTotalAmount(),
                invoice.getPaymentStatus(),
                items
        );
    }
}
