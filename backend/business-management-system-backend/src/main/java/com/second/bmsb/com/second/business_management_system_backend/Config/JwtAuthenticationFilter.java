
package com.second.bmsb.com.second.business_management_system_backend.Config;

import java.io.IOException;
import java.util.List;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import com.second.bmsb.com.second.business_management_system_backend.entities.CustomerEntity;
import com.second.bmsb.com.second.business_management_system_backend.repositories.CustomerRepository;
import com.second.bmsb.com.second.business_management_system_backend.services.JwtService;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private static final String ADMIN_EMAIL = "admin@gmail.com";

    private final JwtService jwtService;
    private final CustomerRepository customerRepository;

    // Manual constructor
    public JwtAuthenticationFilter(
            JwtService jwtService,
            CustomerRepository customerRepository) {

        this.jwtService = jwtService;
        this.customerRepository = customerRepository;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain)
            throws ServletException, IOException {

        String authHeader = request.getHeader("Authorization");

        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            return;
        }

        String token = authHeader.substring(7);

        try {
        	Long customerId = jwtService.extractCustomerId(token);

        	if (customerId != null &&
        	        jwtService.isTokenValid(token, customerId) &&
        	        SecurityContextHolder.getContext().getAuthentication() == null) {

            	CustomerEntity customer = customerRepository
            	        .findById(customerId)
            	        .orElse(null);

                if (customer != null &&
                        Boolean.TRUE.equals(customer.getActive())) {

                    boolean isAdmin = ADMIN_EMAIL.equalsIgnoreCase(
                            customer.getEmail()
                    );
                    

                    String authority = isAdmin
                            ? "ROLE_ADMIN"
                            : "ROLE_CUSTOMER";

                    UsernamePasswordAuthenticationToken authentication =
                            new UsernamePasswordAuthenticationToken(
                                    customer,
                                    null,
                                    List.of(
                                            new SimpleGrantedAuthority(authority)
                                    )
                            );

                    SecurityContextHolder.getContext()
                            .setAuthentication(authentication);
                }
            }

        } catch (Exception exception) {
            SecurityContextHolder.clearContext();
        }

        filterChain.doFilter(request, response);
    }
}
