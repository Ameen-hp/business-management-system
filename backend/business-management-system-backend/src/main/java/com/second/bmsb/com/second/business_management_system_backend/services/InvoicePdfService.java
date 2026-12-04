
package com.second.bmsb.com.second.business_management_system_backend.services;


import com.lowagie.text.Document;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;


import com.second.bmsb.com.second.business_management_system_backend.entities.CustomerEntity;
import com.second.bmsb.com.second.business_management_system_backend.entities.InvoiceEntity;
import com.second.bmsb.com.second.business_management_system_backend.entities.OrderItemEntity;

import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.time.format.DateTimeFormatter;

@Service
public class InvoicePdfService {

    public byte[] generateInvoicePdf(
            InvoiceEntity invoice,
            CustomerEntity customer) {

        try (ByteArrayOutputStream output = new ByteArrayOutputStream()) {

            Document document = new Document();
            PdfWriter.getInstance(document, output);
            document.open();

            Font titleFont = FontFactory.getFont(
                    FontFactory.HELVETICA_BOLD, 20);

            Font headingFont = FontFactory.getFont(
                    FontFactory.HELVETICA_BOLD, 12);

            Font normalFont = FontFactory.getFont(
                    FontFactory.HELVETICA, 10);

            Paragraph title = new Paragraph("INVOICE", titleFont);
            title.setAlignment(Element.ALIGN_CENTER);
            document.add(title);

            document.add(new Paragraph(" "));
            document.add(new Paragraph(
                    "Invoice Number: " + invoice.getInvoiceNumber(),
                    headingFont));

            document.add(new Paragraph(
                    "Invoice Date: " +
                    (invoice.getIssueDate() == null
                            ? "N/A"
                            : invoice.getIssueDate().format(
                                    DateTimeFormatter.ofPattern("dd MMM yyyy"))),
                    normalFont));

            document.add(new Paragraph(
                    "Order Number: " + invoice.getOrder().getId(),
                    normalFont));

            document.add(new Paragraph(" "));
            document.add(new Paragraph("Bill To", headingFont));
            document.add(new Paragraph(
                    "Customer: " + customer.getFullName(), normalFont));
            document.add(new Paragraph(
                    "Email: " + customer.getEmail(), normalFont));

            if (customer.getAddress() != null
                    && !customer.getAddress().isBlank()) {
                document.add(new Paragraph(
                        "Address: " + customer.getAddress(), normalFont));
            }

            document.add(new Paragraph(" "));

            PdfPTable table = new PdfPTable(
                    new float[]{4, 2, 1, 2, 2});

            table.setWidthPercentage(100);

            addHeader(table, "Product");
            addHeader(table, "SKU");
            addHeader(table, "Qty");
            addHeader(table, "Unit Price");
            addHeader(table, "Line Total");

            for (OrderItemEntity item : invoice.getOrder().getItems()) {
                table.addCell(safe(item.getProductName()));
                table.addCell(safe(item.getLegalId()));
                table.addCell(String.valueOf(item.getQuantity()));
                table.addCell(money(item.getUnitPrice()));
                table.addCell(money(item.getLineTotal()));
            }

            document.add(table);
            document.add(new Paragraph(" "));

            Paragraph total = new Paragraph(
                    "Invoice Total: Rs. " + money(invoice.getTotalAmount()),
                    headingFont);

            total.setAlignment(Element.ALIGN_RIGHT);
            document.add(total);

            Paragraph status = new Paragraph(
                    "Payment Status: " +
                    safe(invoice.getPaymentStatus()),
                    normalFont);

            status.setAlignment(Element.ALIGN_RIGHT);
            document.add(status);

            document.close();
            return output.toByteArray();

        } catch (Exception ex) {
            throw new IllegalStateException(
                    "Unable to generate invoice PDF", ex);
        }
    }

    private void addHeader(PdfPTable table, String value) {
        Font font = FontFactory.getFont(
                FontFactory.HELVETICA_BOLD, 9);

        PdfPCell cell = new PdfPCell(new Phrase(value, font));
        cell.setHorizontalAlignment(Element.ALIGN_CENTER);
        cell.setPadding(6);
        table.addCell(cell);
    }

    private String money(BigDecimal amount) {
        return amount == null ? "0.00" : amount.toPlainString();
    }

    private String safe(String value) {
        return value == null ? "" : value;
    }
}
