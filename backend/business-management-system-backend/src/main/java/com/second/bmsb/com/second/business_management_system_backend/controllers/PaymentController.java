
package com.second.bmsb.com.second.business_management_system_backend.controllers;

import com.second.bmsb.com.second.business_management_system_backend.entities.PaymentEntity;
import com.second.bmsb.com.second.business_management_system_backend.repositories.PaymentRepository;
import com.second.bmsb.com.second.business_management_system_backend.services.PaymentService;

import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/v1/payments")
public class PaymentController {

    private final PaymentRepository paymentRepository;
    private final PaymentService paymentService;

    public PaymentController(
            PaymentRepository paymentRepository,
            PaymentService paymentService) {
        this.paymentRepository = paymentRepository;
        this.paymentService = paymentService;
    }

    @GetMapping
    public ResponseEntity<List<PaymentResponse>> getAllPayments() {

        List<PaymentResponse> payments = paymentRepository
                .findAll(Sort.by(Sort.Direction.DESC, "createdOn"))
                .stream()
                .map(payment -> new PaymentResponse(
                        payment.getId(),
                        payment.getOrder().getId(),
                        payment.getAmount(),
                        payment.getCurrency(),
                        payment.getPaymentStatus().name(),
                        payment.getStripeSessionId(),
                        payment.getStripePaymentIntentId(),
                        payment.getCreatedOn(),
                        payment.getPaidOn()
                ))
                .toList();

        return ResponseEntity.ok(payments);
    }

    public record PaymentResponse(
            Long id,
            Long orderId,
            BigDecimal amount,
            String currency,
            String status,
            String stripeSessionId,
            String stripePaymentIntentId,
            LocalDateTime createdOn,
            LocalDateTime paidOn
    ) {}
    
    @PostMapping("/checkout/{orderId}")
    public ResponseEntity<CheckoutResponse> createCheckout(
            @PathVariable Long orderId) throws Exception {

        String checkoutUrl = paymentService.createCheckoutSession(orderId);

        return ResponseEntity.ok(
                new CheckoutResponse(checkoutUrl)
        );
    }

    public record CheckoutResponse(String checkoutUrl) {}
}
