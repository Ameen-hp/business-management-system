package com.second.bmsb.com.second.business_management_system_backend.captcha.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.second.bmsb.com.second.business_management_system_backend.captcha.dtos.CaptchaResponse;

import com.second.bmsb.com.second.business_management_system_backend.captcha.dtos.CaptchaVerifyRequest;

import com.second.bmsb.com.second.business_management_system_backend.captcha.dtos.CaptchaVerifyResponse;

import com.second.bmsb.com.second.business_management_system_backend.captcha.service.CaptchaService;


@RestController
@RequestMapping("/api/v1/captcha")
public class CaptchaController {

    private final CaptchaService captchaService;

    public CaptchaController(CaptchaService captchaService) {
        this.captchaService = captchaService;
    }

    @GetMapping("/challenge")
    public CaptchaResponse getChallenge() {

        return captchaService.generateChallenge();
    }

    @PostMapping("/verify")
    public CaptchaVerifyResponse verifyCaptcha(
            @RequestBody CaptchaVerifyRequest request) {

        return captchaService.verifyCaptcha(request);
    }
}