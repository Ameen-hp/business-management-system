package com.second.bmsb.com.second.business_management_system_backend.captcha.model;

import java.time.LocalDateTime;

public class CaptchaChallenge {

    private String challengeId;
    private String answer;
    private LocalDateTime expiresAt;
    private boolean used;

    public CaptchaChallenge(
            String challengeId,
            String answer,
            LocalDateTime expiresAt) {

        this.challengeId = challengeId;
        this.answer = answer;
        this.expiresAt = expiresAt;
        this.used = false;
    }

    public String getChallengeId() {
        return challengeId;
    }

    public String getAnswer() {
        return answer;
    }

    public LocalDateTime getExpiresAt() {
        return expiresAt;
    }

    public boolean isUsed() {
        return used;
    }

    public void setUsed(boolean used) {
        this.used = used;
    }
}