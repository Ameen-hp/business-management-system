
package com.second.bmsb.com.second.business_management_system_backend.services;

import com.second.bmsb.com.second.business_management_system_backend.dtos.ProductRequestDto;
import com.second.bmsb.com.second.business_management_system_backend.dtos.ProductResponseDto;
import com.second.bmsb.com.second.business_management_system_backend.entities.CategoryEntity;
import com.second.bmsb.com.second.business_management_system_backend.entities.ProductEntity;
import com.second.bmsb.com.second.business_management_system_backend.exceptions.*;
import com.second.bmsb.com.second.business_management_system_backend.repositories.CategoryRepository;
import com.second.bmsb.com.second.business_management_system_backend.repositories.ProductRepository;

import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
public class ProductService {

    private static final Logger log =
            LoggerFactory.getLogger(ProductService.class);

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;

    public ProductService(
            ProductRepository productRepository,
            CategoryRepository categoryRepository) {

        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
    }



@Transactional
public ProductResponseDto createProduct(
        ProductRequestDto request,
        MultipartFile image) {

    // 1. Validate incoming request
    validateRequest(request, true);

    try {
        // 2. Normalize the product legal ID
        String legalId = request.getLegalId().trim();

        // 3. Check whether this legal ID already exists
        if (productRepository.existsByLegalIdIgnoreCase(legalId)) {
            throw new DataAlreadyExist(
                    "Product with this SKU already exists"
            );
        }

        // 4. Find the category from the database
        CategoryEntity category = categoryRepository.findById(
                request.getCategoryId()
        ).orElseThrow(() ->
                new BusinessException(
                        "Category not found with ID: "
                                + request.getCategoryId()
                )
        );

        // 5. Create a new product entity
        ProductEntity product = new ProductEntity();

        product.setName(request.getName().trim());
        product.setLegalId(legalId);
        product.setCategory(category);
        product.setPrice(request.getPrice());
        product.setDescription(
                normalizeDescription(request.getDescription())
        );

        // 6. Handle product image
        product.setProductImage(getImageBytes(image));

        if (image != null && !image.isEmpty()) {
            product.setProductImageContentType(image.getContentType());
        }

        // 7. Set product status
        product.setStatus(
                request.getStatus() == null
                        || request.getStatus().isBlank()
                        ? "Active"
                        : normalizeStatus(request.getStatus())
        );

        // 8. Save product in database
        ProductEntity savedProduct = productRepository.save(product);

        // 9. Log successful creation
        log.info(
                "Product created successfully. ID: {}, Legal ID: {}",
                savedProduct.getId(),
                savedProduct.getLegalId()
        );

        // 10. Convert entity into response DTO
        return mapToResponse(savedProduct);

    } catch (InvalidData | DataAlreadyExist | BusinessException ex) {

        // Preserve business and validation exceptions
        throw ex;

    } catch (DataAccessException ex) {

        // Log the original database exception
        log.error(
                "Database error while creating product. Legal ID: {}",
                request.getLegalId(),
                ex
        );

        // Preserve the original exception as the cause
        throw new DataSaveException(
                "Unable to save product: " + ex.getMostSpecificCause().getMessage()
        );
    }
}

    // Get all products
    @Transactional(readOnly = true)
    public List<ProductResponseDto> getAllProducts() {
        try {
            return productRepository.findAll()
                    .stream()
                    .map(this::mapToResponse)
                    .toList();

        } catch (DataAccessException ex) {
            log.error("Database error while fetching products", ex);
            throw new DataReadException("Unable to retrieve products");
        }
    }

    // Get product by ID
    @Transactional(readOnly = true)
    public ProductResponseDto getProductById(Long id) {

        validateId(id);

        try {
            ProductEntity product = productRepository.findById(id)
                    .orElseThrow(() ->
                            new BusinessException(
                                    "Product not found with ID: " + id));

            return mapToResponse(product);

        } catch (InvalidData | BusinessException ex) {
            throw ex;
        } catch (DataAccessException ex) {
            log.error("Database error while fetching product {}", id, ex);
            throw new DataReadException("Unable to retrieve product");
        }
    }

    // Update product
    @Transactional
    public ProductResponseDto updateProduct(
            Long id,
            ProductRequestDto request,
            MultipartFile image) {

        validateId(id);
        validateRequest(request, false);

        try {
            ProductEntity product = productRepository.findById(id)
                    .orElseThrow(() ->
                            new BusinessException(
                                    "Product not found with ID: " + id));

            String legalId = request.getLegalId().trim();

            if (productRepository.existsByLegalIdIgnoreCaseAndIdNot(legalId, id)) {
                throw new DataAlreadyExist(
                        "Another product already uses this SKU");
            }

            CategoryEntity category = categoryRepository.findById(
                    request.getCategoryId()
            ).orElseThrow(() ->
                    new BusinessException(
                            "Category not found with ID: " + request.getCategoryId()));

            product.setName(request.getName().trim());
            product.setLegalId(legalId);
            product.setCategory(category);
            product.setPrice(request.getPrice());
            product.setDescription(normalizeDescription(request.getDescription()));

            product.setLegalId(
                    request.getLegalId() == null
                            ? null
                            : request.getLegalId().trim()
            );

            // Replace the image only when a new image is uploaded.
            if (image != null && !image.isEmpty()) {
                product.setProductImage(getImageBytes(image));
                product.setProductImageContentType(image.getContentType());
            }

            if (request.getStatus() != null
                    && !request.getStatus().isBlank()) {
                product.setStatus(normalizeStatus(request.getStatus()));
            }

            ProductEntity updatedProduct = productRepository.save(product);

            log.info("Product updated successfully. ID: {}", id);

            return mapToResponse(updatedProduct);

        } catch (InvalidData | DataAlreadyExist | BusinessException ex) {
            throw ex;
        } catch (DataAccessException ex) {
            log.error("Database error while updating product {}", id, ex);
            throw new DataSaveException("Unable to update product");
        }
    }

    // Change product status
    @Transactional
    public ProductResponseDto updateProductStatus(
            Long id,
            String status) {

        validateId(id);

        String normalizedStatus = normalizeStatus(status);

        try {
            ProductEntity product = productRepository.findById(id)
                    .orElseThrow(() ->
                            new BusinessException(
                                    "Product not found with ID: " + id));

            product.setStatus(normalizedStatus);

            ProductEntity updatedProduct = productRepository.save(product);

            log.info("Product status updated. ID: {}, Status: {}",
                    id, normalizedStatus);

            return mapToResponse(updatedProduct);

        } catch (InvalidData | BusinessException ex) {
            throw ex;
        } catch (DataAccessException ex) {
            log.error("Database error while changing product status {}", id, ex);
            throw new DataSaveException("Unable to update product status");
        }
    }

    // Delete product
    @Transactional
    public void deleteProduct(Long id) {

        validateId(id);

        try {
            ProductEntity product = productRepository.findById(id)
                    .orElseThrow(() ->
                            new BusinessException(
                                    "Product not found with ID: " + id));

            productRepository.delete(product);

            log.info("Product deleted successfully. ID: {}", id);

        } catch (InvalidData | BusinessException ex) {
            throw ex;
        } catch (DataAccessException ex) {
            log.error("Database error while deleting product {}", id, ex);
            throw new DataSaveException("Unable to delete product");
        }
    }

    // Request validation
    private void validateRequest(
            ProductRequestDto request,
            boolean creating) {

        if (request == null) {
            throw new InvalidData("Product request cannot be null");
        }

        if (request.getName() == null || request.getName().isBlank()) {
            throw new InvalidData("Product name is required");
        }

        if (request.getName().trim().length() > 150) {
            throw new InvalidData("Product name cannot exceed 150 characters");
        }

        if (request.getLegalId() == null || request.getLegalId().isBlank()) {
            throw new InvalidData("Product SKU is required");
        }

        if (request.getLegalId().trim().length() > 50) {
            throw new InvalidData("Product SKU cannot exceed 50 characters");
        }

        if (request.getCategoryId() == null || request.getCategoryId() <= 0) {
            throw new InvalidData("Product category is required");
        }

        BigDecimal price = request.getPrice();

        if (price == null || price.compareTo(BigDecimal.ZERO) <= 0) {
            throw new InvalidData("Product price must be greater than zero");
        }

        if (price.scale() > 2 || price.precision() > 12) {
            throw new InvalidData(
                    "Product price must have at most 10 integer digits and 2 decimal places");
        }

        if (request.getDescription() != null
                && request.getDescription().length() > 1000) {
            throw new InvalidData(
                    "Product description cannot exceed 1000 characters");
        }

        if (request.getStatus() != null
                && !request.getStatus().isBlank()) {
            normalizeStatus(request.getStatus());
        }
    }

    private void validateId(Long id) {
        if (id == null || id <= 0) {
            throw new InvalidData("Invalid product ID");
        }
    }

    private String normalizeStatus(String status) {
        if (status == null || status.isBlank()) {
            throw new InvalidData("Product status is required");
        }

        String normalized = status.trim();

        if ("Active".equalsIgnoreCase(normalized)) {
            return "Active";
        }

        if ("Inactive".equalsIgnoreCase(normalized)) {
            return "Inactive";
        }

        throw new InvalidData("Product status must be Active or Inactive");
    }

    private String normalizeDescription(String description) {
        return description == null || description.isBlank()
                ? null
                : description.trim();
    }

    // Delete products by category name
    @Transactional
    public long deleteProductsByCategory(String categoryName) {

        if (categoryName == null || categoryName.isBlank()) {
            throw new InvalidData("Category name is required");
        }

        String normalizedCategory = categoryName.trim();

        try {
            CategoryEntity category = categoryRepository
                    .findByNameIgnoreCase(normalizedCategory)
                    .orElseThrow(() ->
                            new BusinessException(
                                    "Category not found: " + normalizedCategory));

            List<ProductEntity> products =
                    productRepository.findByCategory(category);

            long deletedCount = products.size();

            if (deletedCount > 0) {
                productRepository.deleteAll(products);
            }

            log.info(
                    "Deleted {} product(s) from category '{}'",
                    deletedCount,
                    normalizedCategory
            );

            return deletedCount;

        } catch (BusinessException ex) {
            throw ex;
        } catch (DataAccessException ex) {
            log.error(
                    "Failed to delete products for category '{}'",
                    normalizedCategory,
                    ex
            );

            throw new DataSaveException(
                    "Unable to delete products for this category"
            );
        }
    }

 // Map entity to response DTO
    private ProductResponseDto mapToResponse(ProductEntity product) {

        ProductResponseDto response = new ProductResponseDto();

        response.setId(product.getId());
        response.setName(product.getName());
        response.setLegalId(product.getLegalId());

        // Handle products that do not yet have a category
        if (product.getCategory() != null) {
            response.setCategoryId(product.getCategory().getId());
            response.setCategory(product.getCategory().getName());
        } else {
            response.setCategoryId(null);
            response.setCategory(null);
        }

        response.setPrice(product.getPrice());
        response.setDescription(product.getDescription());
        response.setStatus(product.getStatus());

        response.setCreatedOn(product.getCreatedOn());
        response.setUpdatedOn(product.getUpdatedOn());

        response.setProductImageContentType(
                product.getProductImageContentType()
        );

        response.setProductImage(
                product.getProductImage() != null
                        ? java.util.Base64.getEncoder()
                                .encodeToString(product.getProductImage())
                        : null
        );

        System.out.println(
                "ENTITY CONTENT TYPE = " + product.getProductImageContentType()
        );

        return response;
    }

    // Get product by Legal ID
    @Transactional(readOnly = true)
    public ProductResponseDto getProductByLegalId(String legalId) {

        if (legalId == null || legalId.isBlank()) {
            throw new IllegalArgumentException("Legal ID is required");
        }

        ProductEntity product = productRepository.findByLegalId(legalId.trim())
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "No product found with Legal ID: " + legalId
                        )
                );

        return mapToResponse(product);
    }

    // Image helper
    private byte[] getImageBytes(MultipartFile image) {

        if (image == null || image.isEmpty()) {
            return null;
        }

        // Allow only common image formats.
        String contentType = image.getContentType();

        if (contentType == null ||
                !(contentType.equalsIgnoreCase("image/jpeg")
                        || contentType.equalsIgnoreCase("image/png")
                        || contentType.equalsIgnoreCase("image/webp"))) {
            throw new InvalidData(
                    "Only JPEG, PNG, and WebP images are allowed"
            );
        }

        // Limit upload size to 5 MB.
        if (image.getSize() > 5 * 1024 * 1024) {
            throw new InvalidData(
                    "Product image must not exceed 5 MB"
            );
        }

        try {
            return image.getBytes();
        } catch (IOException ex) {
            log.error("Unable to read uploaded product image", ex);
            throw new InvalidData(
                    "Unable to read uploaded product image"
            );
        }
    }
}
