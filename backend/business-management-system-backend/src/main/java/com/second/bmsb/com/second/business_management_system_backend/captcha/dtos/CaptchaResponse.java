package com.second.bmsb.com.second.business_management_system_backend.captcha.dtos;

import java.util.List;

public class CaptchaResponse {

    private String challengeId;
    private String question;
    private List<String> items;

    public CaptchaResponse() {
    }

    public CaptchaResponse(String challengeId, String question, List<String> items) {
        this.challengeId = challengeId;
        this.question = question;
        this.items = items;
    }

    public String getChallengeId() {
        return challengeId;
    }

    public void setChallengeId(String challengeId) {
        this.challengeId = challengeId;
    }

    public String getQuestion() {
        return question;
    }

    public void setQuestion(String question) {
        this.question = question;
    }

    public List<String> getItems() {
        return items;
    }

    public void setItems(List<String> items) {
        this.items = items;
    }
}