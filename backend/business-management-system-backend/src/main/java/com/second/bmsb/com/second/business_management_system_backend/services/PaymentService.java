
package com.second.bmsb.com.second.business_management_system_backend.services;

import com.second.bmsb.com.second.business_management_system_backend.entities.OrderEntity;
import com.second.bmsb.com.second.business_management_system_backend.entities.PaymentEntity;
import com.second.bmsb.com.second.business_management_system_backend.entities.PaymentStatus;
import com.second.bmsb.com.second.business_management_system_backend.repositories.OrderRepository;
import com.second.bmsb.com.second.business_management_system_backend.repositories.PaymentRepository;
import com.stripe.StripeClient;
import com.stripe.model.checkout.Session;
import com.stripe.param.checkout.SessionCreateParams;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

@Service
public class PaymentService {

    private final StripeClient stripeClient;
    private final OrderRepository orderRepository;
    private final PaymentRepository paymentRepository;
    private final String frontendUrl;

    public PaymentService(
            StripeClient stripeClient,
            OrderRepository orderRepository,
            PaymentRepository paymentRepository,
            @Value("${app.frontend-url}") String frontendUrl) {

        this.stripeClient = stripeClient;
        this.orderRepository = orderRepository;
        this.paymentRepository = paymentRepository;
        this.frontendUrl = frontendUrl;
    }

    @Transactional
    public String createCheckoutSession(Long orderId) throws Exception {

        // 1. Find the order
        OrderEntity order = orderRepository.findById(orderId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Order not found"));

        // 2. Only pending orders can start payment
        if (order.getStatus() != OrderEntity.OrderStatus.Pending) {
            throw new IllegalStateException(
                    "Only pending orders can be paid");
        }

        // 3. Calculate amount using the backend order total
        BigDecimal total = order.getTotalAmount();

        if (total == null || total.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException(
                    "Order total must be greater than zero");
        }

        long amountInPence = total
                .multiply(new BigDecimal("100"))
                .longValueExact();

        // 4. Create Stripe Checkout Session
        SessionCreateParams params =
                SessionCreateParams.builder()
                        .setMode(SessionCreateParams.Mode.PAYMENT)
                        .setSuccessUrl(
                                frontendUrl
                                + "/payment/success?session_id={CHECKOUT_SESSION_ID}")
                        .setCancelUrl(
                                frontendUrl + "/payment/cancel")
                        .addLineItem(
                                SessionCreateParams.LineItem.builder()
                                        .setQuantity(1L)
                                        .setPriceData(
                                                SessionCreateParams.LineItem.PriceData
                                                        .builder()
                                                        .setCurrency("gbp")
                                                        .setUnitAmount(amountInPence)
                                                        .setProductData(
                                                                SessionCreateParams.LineItem.PriceData.ProductData
                                                                        .builder()
                                                                        .setName("BMS Order #" + orderId)
                                                                        .build())
                                                        .build())
                                        .build())
                        .build();

        Session session = stripeClient.v1()
                .checkout()
                .sessions()
                .create(params);

        // 5. Save a pending payment record
        PaymentEntity payment = new PaymentEntity();
        payment.setOrder(order);
        payment.setAmount(total);
        payment.setCurrency("GBP");
        payment.setPaymentStatus(PaymentStatus.PENDING);
        payment.setStripeSessionId(session.getId());

        paymentRepository.save(payment);

        // 6. Return the Stripe-hosted checkout URL
        return session.getUrl();
    }
}
