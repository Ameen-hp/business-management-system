package com.second.bmsb.com.second.business_management_system_backend.captcha.dtos;

public class CaptchaVerifyResponse {

    private boolean verified;
    private String verificationToken;
    private String message;

    public CaptchaVerifyResponse() {
    }

    public CaptchaVerifyResponse(
            boolean verified,
            String verificationToken,
            String message) {

        this.verified = verified;
        this.verificationToken = verificationToken;
        this.message = message;
    }

    public boolean isVerified() {
        return verified;
    }

    public void setVerified(boolean verified) {
        this.verified = verified;
    }

    public String getVerificationToken() {
        return verificationToken;
    }

    public void setVerificationToken(String verificationToken) {
        this.verificationToken = verificationToken;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }
}