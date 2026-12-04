package com.second.bmsb.com.second.business_management_system_backend.captcha.service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.security.SecureRandom;

import org.springframework.stereotype.Service;

import com.second.bmsb.com.second.business_management_system_backend.captcha.dtos.CaptchaResponse;

import com.second.bmsb.com.second.business_management_system_backend.captcha.dtos.CaptchaVerifyRequest;

import com.second.bmsb.com.second.business_management_system_backend.captcha.dtos.CaptchaVerifyResponse;

import com.second.bmsb.com.second.business_management_system_backend.captcha.model.CaptchaChallenge;

@Service
public class CaptchaService {

    private final SecureRandom random = new SecureRandom();

    private final Map<String, CaptchaChallenge> challenges =
            new ConcurrentHashMap<>();

    private static final int EXPIRY_MINUTES = 2;

    public CaptchaResponse generateChallenge() {

        String challengeId = UUID.randomUUID().toString();

        int start = random.nextInt(10) + 1;
        int difference = (random.nextInt(5) + 1) * 2;

        List<Integer> numbers = new ArrayList<>();

        // Create correct pattern
        for (int i = 0; i < 5; i++) {
            numbers.add(start + (difference * i));
        }

        // Select the position that will break the pattern
        int wrongIndex = random.nextInt(5);

        int correctValue = numbers.get(wrongIndex);

        int wrongValue;

        do {
            wrongValue = correctValue + random.nextInt(9) + 1;
        } while (wrongValue == correctValue);

        numbers.set(wrongIndex, wrongValue);

        List<String> items = numbers.stream()
                .map(String::valueOf)
                .toList();

        String answer = String.valueOf(wrongValue);

        CaptchaChallenge challenge =
                new CaptchaChallenge(
                        challengeId,
                        answer,
                        LocalDateTime.now().plusMinutes(EXPIRY_MINUTES)
                );

        challenges.put(challengeId, challenge);

        return new CaptchaResponse(
                challengeId,
                "Find the item that doesn't follow the pattern:",
                items
        );
    }

    public CaptchaVerifyResponse verifyCaptcha(
            CaptchaVerifyRequest request) {

        CaptchaChallenge challenge =
                challenges.get(request.getChallengeId());

        if (challenge == null) {
            return new CaptchaVerifyResponse(
                    false,
                    null,
                    "CAPTCHA expired or invalid"
            );
        }

        if (challenge.isUsed()) {
            return new CaptchaVerifyResponse(
                    false,
                    null,
                    "CAPTCHA has already been used"
            );
        }

        if (LocalDateTime.now().isAfter(challenge.getExpiresAt())) {

            challenges.remove(request.getChallengeId());

            return new CaptchaVerifyResponse(
                    false,
                    null,
                    "CAPTCHA expired"
            );
        }

        if (!challenge.getAnswer().equals(request.getAnswer())) {

            return new CaptchaVerifyResponse(
                    false,
                    null,
                    "Incorrect security verification"
            );
        }

        // CAPTCHA is now consumed
        challenge.setUsed(true);

        String verificationToken =
                UUID.randomUUID().toString();

        return new CaptchaVerifyResponse(
                true,
                verificationToken,
                "Security verification successful"
        );
    }
}