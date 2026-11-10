package com.second.bmsb.com.second.business_management_system_backend.repositories;

import com.second.bmsb.com.second.business_management_system_backend.entities.PaymentEntity;
import com.second.bmsb.com.second.business_management_system_backend.entities.PaymentStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PaymentRepository
        extends JpaRepository<PaymentEntity, Long> {

    Optional<PaymentEntity> findByStripeSessionId(String stripeSessionId);

    List<PaymentEntity> findByOrderId(Long orderId);

    List<PaymentEntity> findByOrderIdAndPaymentStatus(
            Long orderId,
            PaymentStatus paymentStatus
    );
}