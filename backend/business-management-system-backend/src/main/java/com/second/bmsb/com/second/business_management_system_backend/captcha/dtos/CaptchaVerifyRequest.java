package com.second.bmsb.com.second.business_management_system_backend.captcha.dtos;

public class CaptchaVerifyRequest {

    private String challengeId;
    private String answer;

    public CaptchaVerifyRequest() {
    }

    public String getChallengeId() {
        return challengeId;
    }

    public void setChallengeId(String challengeId) {
        this.challengeId = challengeId;
    }

    public String getAnswer() {
        return answer;
    }

    public void setAnswer(String answer) {
        this.answer = answer;
    }
}