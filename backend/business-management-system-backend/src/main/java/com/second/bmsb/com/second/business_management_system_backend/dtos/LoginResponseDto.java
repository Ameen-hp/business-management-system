
package com.second.bmsb.com.second.business_management_system_backend.dtos;

import com.fasterxml.jackson.annotation.JsonProperty;

public class LoginResponseDto {

    private String accessToken;
    private Long userId;
    private String fullName;
    private String email;

    @JsonProperty("isAdmin")
    private boolean admin;

    public LoginResponseDto(
            String accessToken,
            Long userId,
            String fullName,
            String email,
            boolean admin) {

        this.accessToken = accessToken;
        this.userId = userId;
        this.fullName = fullName;
        this.email = email;
        this.admin = admin;
    }

    public String getAccessToken() {
        return accessToken;
    }

    public Long getUserId() {
        return userId;
    }

    public String getFullName() {
        return fullName;
    }

    public String getEmail() {
        return email;
    }

    @JsonProperty("isAdmin")
    public boolean isAdmin() {
        return admin;
    }
}
