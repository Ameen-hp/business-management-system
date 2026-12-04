
package com.second.bmsb.com.second.business_management_system_backend.services;

import com.second.bmsb.com.second.business_management_system_backend.dtos.CategoryRequestDto;
import com.second.bmsb.com.second.business_management_system_backend.dtos.CategoryResponseDto;
import com.second.bmsb.com.second.business_management_system_backend.entities.CategoryEntity;
import com.second.bmsb.com.second.business_management_system_backend.entities.ProductEntity;
import com.second.bmsb.com.second.business_management_system_backend.exceptions.*;
import com.second.bmsb.com.second.business_management_system_backend.repositories.CategoryRepository;
import com.second.bmsb.com.second.business_management_system_backend.repositories.ProductRepository;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CategoryService {

    private static final Logger log =
            LoggerFactory.getLogger(CategoryService.class);

    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;

    public CategoryService(
            CategoryRepository categoryRepository,
            ProductRepository productRepository) {

        this.categoryRepository = categoryRepository;
        this.productRepository = productRepository;
    }

    // Create category
    @Transactional
    public CategoryResponseDto createCategory(CategoryRequestDto request) {

        validateRequest(request);

        try {
            String name = request.getName().trim();

            if (categoryRepository.existsByNameIgnoreCase(name)) {
                throw new DataAlreadyExist(
                        "Category with this name already exists");
            }

            CategoryEntity category = new CategoryEntity();

            category.setName(name);
            category.setDescription(normalizeDescription(request.getDescription()));
            category.setStatus(
                    request.getStatus() == null || request.getStatus().isBlank()
                            ? "Active"
                            : normalizeStatus(request.getStatus())
            );

            CategoryEntity saved = categoryRepository.save(category);

            log.info("Category created successfully. ID: {}", saved.getId());

            return mapToResponse(saved);

        } catch (InvalidData | DataAlreadyExist ex) {
            throw ex;
        } catch (DataAccessException ex) {
            log.error("Database error while creating category", ex);
            throw new DataSaveException("Unable to save category");
        }
    }

    // Get all categories
    @Transactional(readOnly = true)
    public List<CategoryResponseDto> getAllCategories() {

        try {
            return categoryRepository.findAll()
                    .stream()
                    .map(this::mapToResponse)
                    .toList();

        } catch (DataAccessException ex) {
            log.error("Database error while fetching categories", ex);
            throw new DataReadException("Unable to retrieve categories");
        }
    }

    // Get category by ID
    @Transactional(readOnly = true)
    public CategoryResponseDto getCategoryById(Long id) {

        validateId(id);

        try {
            CategoryEntity category = categoryRepository.findById(id)
                    .orElseThrow(() ->
                            new BusinessException(
                                    "Category not found with ID: " + id));

            return mapToResponse(category);

        } catch (InvalidData | BusinessException ex) {
            throw ex;
        } catch (DataAccessException ex) {
            log.error("Database error while fetching category {}", id, ex);
            throw new DataReadException("Unable to retrieve category");
        }
    }

    // Update category
    @Transactional
   public CategoryResponseDto updateCategory(
        Long id,
        CategoryRequestDto request) {

    validateId(id);
    validateRequest(request);

    try {
        CategoryEntity category = categoryRepository.findById(id)
                .orElseThrow(() ->
                        new BusinessException(
                                "Category not found with ID: " + id));

        String newName = request.getName().trim();

        if (categoryRepository.existsByNameIgnoreCaseAndIdNot(newName, id)) {
            throw new DataAlreadyExist(
                    "Another category already uses this name");
        }

        category.setName(newName);

        category.setDescription(
                normalizeDescription(request.getDescription()));

        if (request.getStatus() != null
                && !request.getStatus().isBlank()) {

            category.setStatus(
                    normalizeStatus(request.getStatus()));
        }

        CategoryEntity updated = categoryRepository.save(category);

        log.info("Category updated successfully. ID: {}", id);

        return mapToResponse(updated);

    } catch (InvalidData | DataAlreadyExist | BusinessException ex) {
        throw ex;
    } catch (DataAccessException ex) {
        log.error("Database error while updating category {}", id, ex);
        throw new DataSaveException("Unable to update category");
    }
}
    // Change category status
    @Transactional
    public CategoryResponseDto updateCategoryStatus(Long id, String status) {

        validateId(id);

        String normalizedStatus = normalizeStatus(status);

        try {
            CategoryEntity category = categoryRepository.findById(id)
                    .orElseThrow(() ->
                            new BusinessException(
                                    "Category not found with ID: " + id));

            category.setStatus(normalizedStatus);

            CategoryEntity updated = categoryRepository.save(category);

            log.info(
                    "Category status updated. ID: {}, Status: {}",
                    id,
                    normalizedStatus
            );

            return mapToResponse(updated);

        } catch (InvalidData | BusinessException ex) {
            throw ex;
        } catch (DataAccessException ex) {
            log.error("Database error while updating category status {}", id, ex);
            throw new DataSaveException("Unable to update category status");
        }
    }

    // Delete category
    @Transactional
    public void deleteCategory(Long id) {

        validateId(id);

        try {
            CategoryEntity category = categoryRepository.findById(id)
                    .orElseThrow(() ->
                            new BusinessException(
                                    "Category not found with ID: " + id));

            long productCount =
            		productRepository.countByCategory(category);

            if (productCount > 0) {
                throw new InvalidData(
                        "Cannot delete this category because "
                                + productCount + " product(s) belong to it");
            }

            categoryRepository.delete(category);

            log.info("Category deleted successfully. ID: {}", id);

        } catch (InvalidData | BusinessException ex) {
            throw ex;
        } catch (DataAccessException ex) {
            log.error("Database error while deleting category {}", id, ex);
            throw new DataSaveException("Unable to delete category");
        }
    }

    // Validation
    private void validateRequest(CategoryRequestDto request) {

        if (request == null) {
            throw new InvalidData("Category request cannot be null");
        }

        if (request.getName() == null || request.getName().isBlank()) {
            throw new InvalidData("Category name is required");
        }

        if (request.getName().trim().length() > 100) {
            throw new InvalidData("Category name cannot exceed 100 characters");
        }

        if (request.getDescription() != null
                && request.getDescription().length() > 500) {
            throw new InvalidData(
                    "Category description cannot exceed 500 characters");
        }

        if (request.getStatus() != null && !request.getStatus().isBlank()) {
            normalizeStatus(request.getStatus());
        }
    }

    private void validateId(Long id) {
        if (id == null || id <= 0) {
            throw new InvalidData("Invalid category ID");
        }
    }

    private String normalizeStatus(String status) {

        if (status == null || status.isBlank()) {
            throw new InvalidData("Category status is required");
        }

        if ("Active".equalsIgnoreCase(status.trim())) {
            return "Active";
        }

        if ("Inactive".equalsIgnoreCase(status.trim())) {
            return "Inactive";
        }

        throw new InvalidData("Category status must be Active or Inactive");
    }

    private String normalizeDescription(String description) {
        return description == null || description.isBlank()
                ? null
                : description.trim();
    }

    // Map entity to response DTO
    private CategoryResponseDto mapToResponse(CategoryEntity category) {

        CategoryResponseDto response = new CategoryResponseDto();

        response.setId(category.getId());
        response.setName(category.getName());
        response.setDescription(category.getDescription());
        response.setStatus(category.getStatus());

        response.setProductCount(
        		productRepository.countByCategory(category)        );

        response.setCreatedAt(category.getCreatedAt());
        response.setUpdatedAt(category.getUpdatedAt());

        return response;
    }
}