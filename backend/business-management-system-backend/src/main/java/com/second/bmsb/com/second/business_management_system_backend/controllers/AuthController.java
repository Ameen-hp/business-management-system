package com.second.bmsb.com.second.business_management_system_backend.controllers;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.second.bmsb.com.second.business_management_system_backend.dtos.LoginRequestDto;
import com.second.bmsb.com.second.business_management_system_backend.dtos.LoginResponseDto;
import com.second.bmsb.com.second.business_management_system_backend.services.AuthService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/auth")

public class AuthController {

    private final AuthService authService;
    public AuthController(AuthService authService) {
    	this.authService = authService;
    }
    @PostMapping("/login")
    public ResponseEntity<LoginResponseDto> login(
            @Valid @RequestBody LoginRequestDto request) {

        return ResponseEntity.ok(authService.login(request));
    }
}