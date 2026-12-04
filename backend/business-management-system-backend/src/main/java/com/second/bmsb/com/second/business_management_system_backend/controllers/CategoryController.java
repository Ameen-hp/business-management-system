
package com.second.bmsb.com.second.business_management_system_backend.controllers;

import com.second.bmsb.com.second.business_management_system_backend.dtos.CategoryRequestDto;
import com.second.bmsb.com.second.business_management_system_backend.dtos.CategoryResponseDto;
import com.second.bmsb.com.second.business_management_system_backend.services.CategoryService;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/categories")
public class CategoryController {

    private static final Logger log =
            LoggerFactory.getLogger(CategoryController.class);

    private final CategoryService categoryService;

    public CategoryController(CategoryService categoryService) {
        this.categoryService = categoryService;
    }

    // Create category
    @PostMapping
    public ResponseEntity<CategoryResponseDto> createCategory(
            @RequestBody CategoryRequestDto request) {

        log.info("Request received to create category");

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(categoryService.createCategory(request));
    }

    // Get all categories
    @GetMapping
    public ResponseEntity<List<CategoryResponseDto>> getAllCategories() {

        log.info("Request received to fetch all categories");

        return ResponseEntity.ok(categoryService.getAllCategories());
    }

    // Get category by ID
    @GetMapping("/{id}")
    public ResponseEntity<CategoryResponseDto> getCategoryById(
            @PathVariable Long id) {

        log.info("Request received to fetch category ID: {}", id);

        return ResponseEntity.ok(categoryService.getCategoryById(id));
    }

    // Update category
    @PutMapping("/{id}")
    public ResponseEntity<CategoryResponseDto> updateCategory(
            @PathVariable Long id,
            @RequestBody CategoryRequestDto request) {

        log.info("Request received to update category ID: {}", id);

        return ResponseEntity.ok(
                categoryService.updateCategory(id, request)
        );
    }

    // Change category status
    @PatchMapping("/{id}/status")
    public ResponseEntity<CategoryResponseDto> updateCategoryStatus(
            @PathVariable Long id,
            @RequestParam String status) {

        log.info("Request received to update category status. ID: {}", id);

        return ResponseEntity.ok(
                categoryService.updateCategoryStatus(id, status)
        );
    }

    // Delete category
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteCategory(@PathVariable Long id) {

        log.info("Request received to delete category ID: {}", id);

        categoryService.deleteCategory(id);

        return ResponseEntity.noContent().build();
    }
}