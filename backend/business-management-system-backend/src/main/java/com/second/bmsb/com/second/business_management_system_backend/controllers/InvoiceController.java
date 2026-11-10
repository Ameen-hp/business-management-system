
package com.second.bmsb.com.second.business_management_system_backend.controllers;

import com.second.bmsb.com.second.business_management_system_backend.dtos.InvoiceResponse;
import com.second.bmsb.com.second.business_management_system_backend.services.InvoiceEmailService;
import com.second.bmsb.com.second.business_management_system_backend.services.InvoiceService;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/invoices")
public class InvoiceController {

    private static final Logger log =
            LoggerFactory.getLogger(InvoiceController.class);

    private final InvoiceService invoiceService;
    private final InvoiceEmailService invoiceEmailService;

    public InvoiceController(
            InvoiceService invoiceService,
            InvoiceEmailService invoiceEmailService) {

        this.invoiceService = invoiceService;
        this.invoiceEmailService = invoiceEmailService;
    }

    // Admin: view all invoices
    @GetMapping
    public List<InvoiceResponse> getAllInvoices() {
        return invoiceService.getAllInvoices();
    }

    // Customer: view their invoices
    @GetMapping("/customer/{customerId}")
    public List<InvoiceResponse> getCustomerInvoices(
            @PathVariable Long customerId) {

        return invoiceService.getCustomerInvoices(customerId);
    }

    // View one invoice by its database ID
    @GetMapping("/{invoiceId}")
    public InvoiceResponse getInvoiceById(
            @PathVariable Long invoiceId) {

        return invoiceService.getInvoiceById(invoiceId);
    }

    // Send invoice PDF to the customer's registered email
    @PostMapping("/{invoiceId}/send-email")
    public ResponseEntity<Map<String, String>> sendInvoiceEmail(
            @PathVariable Long invoiceId) {

        try {
            log.info(
                    "Starting invoice email process. Invoice ID: {}",
                    invoiceId
            );

            invoiceEmailService.sendInvoiceEmail(invoiceId);

            log.info(
                    "Invoice email sent successfully. Invoice ID: {}",
                    invoiceId
            );

            return ResponseEntity.ok(Map.of(
                    "message",
                    "Invoice email sent successfully"
            ));

        } catch (Exception e) {

            log.error(
                    "Failed to send invoice email. Invoice ID: {}",
                    invoiceId,
                    e
            );

            String errorMessage = e.getMessage();

            if (errorMessage == null || errorMessage.isBlank()) {
                errorMessage = "An unexpected error occurred while sending the invoice email.";
            }

            return ResponseEntity
                    .status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of(
                            "message",
                            "Failed to send invoice email: " + errorMessage
                    ));
        }
    }
}
