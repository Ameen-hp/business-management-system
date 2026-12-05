package com.second.bmsb.com.second.business_management_system_backend.services;

import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.second.bmsb.com.second.business_management_system_backend.dtos.LoginRequestDto;
import com.second.bmsb.com.second.business_management_system_backend.dtos.LoginResponseDto;
import com.second.bmsb.com.second.business_management_system_backend.entities.CustomerEntity;
import com.second.bmsb.com.second.business_management_system_backend.repositories.CustomerRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AuthService {

    private static final String ADMIN_EMAIL = "admin@gmail.com";

    private final CustomerRepository customerRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(
            CustomerRepository customerRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService) {

        this.customerRepository = customerRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    public LoginResponseDto login(LoginRequestDto request) {

        String email = request.getEmail().trim().toLowerCase();

        CustomerEntity customer = customerRepository
                .findByEmailIgnoreCase(email)
                .orElseThrow(() ->
                        new BadCredentialsException("Invalid email or password"));

        if (!passwordEncoder.matches(
                request.getPassword(),
                customer.getPassword())) {

            throw new BadCredentialsException("Invalid email or password");
        }
        
        if (!"A".equals(customer.getRecordStatus())) {
            throw new BadCredentialsException("Not Approved");
        }
        if (!Boolean.TRUE.equals(customer.getActive())) {
            throw new DisabledException("Your account is inactive");
        }

        boolean isAdmin = ADMIN_EMAIL.equalsIgnoreCase(customer.getEmail());

        String token = jwtService.generateToken(customer);

        return new LoginResponseDto(
                token,
                customer.getId(),
                customer.getFullName(),
                customer.getEmail(),
                isAdmin
        );
    }
}