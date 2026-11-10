package com.second.bmsb.com.second.business_management_system_backend.services;

import java.util.Date;

import javax.crypto.SecretKey;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.second.bmsb.com.second.business_management_system_backend.entities.CustomerEntity;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;

@Service
public class JwtService {

    private final SecretKey secretKey;
    private final long expirationMs;

    public JwtService(
            @Value("${app.jwt.secret}") String secret,
            @Value("${app.jwt.expiration-ms}") long expirationMs) {

        this.secretKey = Keys.hmacShaKeyFor(
                Decoders.BASE64.decode(secret));

        this.expirationMs = expirationMs;
    }

    // Generate JWT
    public String generateToken(CustomerEntity customer) {

        Date issuedAt = new Date();
        Date expiration = new Date(
                issuedAt.getTime() + expirationMs);

        return Jwts.builder()
                .subject(customer.getId().toString())
                .issuedAt(issuedAt)
                .expiration(expiration)
                .signWith(secretKey)
                .compact();
    }

    // Extract customer ID from JWT
    public Long extractCustomerId(String token) {

        Claims claims = extractAllClaims(token);

        return Long.valueOf(claims.getSubject());
    }

    // Validate JWT
    public boolean isTokenValid(String token, Long customerId) {

        try {
            Claims claims = extractAllClaims(token);

            Long tokenCustomerId =
                    Long.valueOf(claims.getSubject());

            return tokenCustomerId.equals(customerId)
                    && claims.getExpiration().after(new Date());

        } catch (JwtException | IllegalArgumentException ex) {
            return false;
        }
    }

    // Extract all claims
    private Claims extractAllClaims(String token) {

        return Jwts.parser()
                .verifyWith(secretKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }
}