
package com.second.bmsb.com.second.business_management_system_backend.controllers;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.second.bmsb.com.second.business_management_system_backend.dtos.DashboardResponseDto;
import com.second.bmsb.com.second.business_management_system_backend.services.DashboardService;

@RestController
@RequestMapping("/api/v1/admin/dashboard")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping
    public ResponseEntity<DashboardResponseDto> getDashboard() {
        DashboardResponseDto response = dashboardService.getDashboardData();
        return ResponseEntity.ok(response);
    }
}
