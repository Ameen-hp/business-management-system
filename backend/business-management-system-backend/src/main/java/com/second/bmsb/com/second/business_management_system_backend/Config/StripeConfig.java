
package com.second.bmsb.com.second.business_management_system_backend.Config;

import com.stripe.StripeClient;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class StripeConfig {

    @Bean
    public StripeClient stripeClient(
            @Value("${stripe.secret-key}") String secretKey) {

        return new StripeClient(secretKey);
    }
}
