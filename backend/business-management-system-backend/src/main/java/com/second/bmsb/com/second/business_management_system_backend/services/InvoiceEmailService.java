
package com.second.bmsb.com.second.business_management_system_backend.services;

import com.second.bmsb.com.second.business_management_system_backend.entities.CustomerEntity;
import com.second.bmsb.com.second.business_management_system_backend.entities.InvoiceEntity;
import com.second.bmsb.com.second.business_management_system_backend.repositories.CustomerRepository;
import com.second.bmsb.com.second.business_management_system_backend.repositories.InvoiceRepository;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpStatus;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class InvoiceEmailService {

    private final InvoiceRepository invoiceRepository;
    private final CustomerRepository customerRepository;
    private final InvoicePdfService invoicePdfService;
    private final JavaMailSender mailSender;

    @Value("${spring.mail.username}")
    private String senderEmail;

    public InvoiceEmailService(
            InvoiceRepository invoiceRepository,
            CustomerRepository customerRepository,
            InvoicePdfService invoicePdfService,
            JavaMailSender mailSender) {

        this.invoiceRepository = invoiceRepository;
        this.customerRepository = customerRepository;
        this.invoicePdfService = invoicePdfService;
        this.mailSender = mailSender;
    }

    @Transactional(readOnly = true)
    public void sendInvoiceEmail(Long invoiceId) {

        InvoiceEntity invoice = invoiceRepository.findById(invoiceId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Invoice not found"));

        Long customerId = invoice.getOrder().getCustomerId();

        CustomerEntity customer = customerRepository.findById(customerId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Customer associated with this invoice was not found"));

        if (customer.getEmail() == null
                || customer.getEmail().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Customer email address is missing");
        }

        byte[] pdf = invoicePdfService.generateInvoicePdf(
                invoice, customer);

        try {
            MimeMessage message = mailSender.createMimeMessage();

            MimeMessageHelper helper = new MimeMessageHelper(
                    message, true, "UTF-8");

            helper.setFrom(senderEmail);
            helper.setTo(customer.getEmail());
            helper.setSubject(
                    "Invoice " + invoice.getInvoiceNumber());

            helper.setText(
                    "Dear " + customer.getFullName() + ",\n\n"
                    + "Please find your invoice attached as a PDF.\n\n"
                    + "Invoice Number: " + invoice.getInvoiceNumber() + "\n"
                    + "Invoice Total: Rs. "
                    + invoice.getTotalAmount() + "\n"
                    + "Payment Status: " + invoice.getPaymentStatus()
                    + "\n\nThank you for your business.\n\n"
                    + "Regards,\nBMS Team");

            helper.addAttachment(
                    "Invoice-" + invoice.getInvoiceNumber() + ".pdf",
                    new ByteArrayResource(pdf),
                    "application/pdf");

            mailSender.send(message);

        } catch (MessagingException | MailException ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Unable to send invoice email. Please try again later.",
                    ex);
        }
    }
}
