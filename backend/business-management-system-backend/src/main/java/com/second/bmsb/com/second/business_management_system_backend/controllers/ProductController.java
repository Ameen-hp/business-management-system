package com.second.bmsb.com.second.business_management_system_backend.controllers;

import com.second.bmsb.com.second.business_management_system_backend.dtos.ProductRequestDto;
import com.second.bmsb.com.second.business_management_system_backend.dtos.ProductResponseDto;
import com.second.bmsb.com.second.business_management_system_backend.services.ProductService;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/products")
public class ProductController {

    private static final Logger log =
            LoggerFactory.getLogger(ProductController.class);

    private final ProductService productService;

    public ProductController(ProductService productService) {
        this.productService = productService;
    }

    // Create product with optional image
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ProductResponseDto> createProduct(
            @RequestPart("product") ProductRequestDto request,
            @RequestPart(value = "image", required = false) MultipartFile image) {

        log.info("Request received to create product");

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(productService.createProduct(request, image));
    }

    // Get all products
    @GetMapping
    public ResponseEntity<List<ProductResponseDto>> getAllProducts() {

        log.info("Request received to fetch all products");

        return ResponseEntity.ok(productService.getAllProducts());
    }

    // Get product by ID
    @GetMapping("/{id}")
    public ResponseEntity<ProductResponseDto> getProductById(
            @PathVariable Long id) {

        log.info("Request received to fetch product ID: {}", id);

        return ResponseEntity.ok(productService.getProductById(id));
    }

    // Update product details and optionally replace its image
    @PutMapping(
            value = "/{id}",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<ProductResponseDto> updateProduct(
            @PathVariable Long id,
            @RequestPart("product") ProductRequestDto request,
            @RequestPart(value = "image", required = false) MultipartFile image) {

        log.info("Request received to update product ID: {}", id);

        return ResponseEntity.ok(
                productService.updateProduct(id, request, image)
        );
    }

    // Change Active / Inactive status
    @PatchMapping("/{id}/status")
    public ResponseEntity<ProductResponseDto> updateProductStatus(
            @PathVariable Long id,
            @RequestParam String status) {

        log.info("Request received to change status for product ID: {}", id);

        return ResponseEntity.ok(
                productService.updateProductStatus(id, status)
        );
    }

    // Delete product
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteProduct(@PathVariable Long id) {

        log.info("Request received to delete product ID: {}", id);

        productService.deleteProduct(id);

        return ResponseEntity.noContent().build();
    }

    // Delete all products in a category
    @DeleteMapping("/category/{categoryName}")
    public ResponseEntity<Map<String, Long>> deleteProductsByCategory(
            @PathVariable String categoryName) {

        log.info(
                "Request received to delete products in category '{}'",
                categoryName
        );

        long deletedCount =
                productService.deleteProductsByCategory(categoryName);

        return ResponseEntity.ok(Map.of("deletedCount", deletedCount));
    }
    
    
    @GetMapping("/legal-id/{legalId}")
    public ResponseEntity<ProductResponseDto> getProductByLegalId(
            @PathVariable String legalId) {

        ProductResponseDto product =
                productService.getProductByLegalId(legalId);

        return ResponseEntity.ok(product);
    }
}