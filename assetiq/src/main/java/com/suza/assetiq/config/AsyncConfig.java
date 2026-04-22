package com.suza.assetiq.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;

/**
 * Application configuration for async email processing
 * Enables asynchronous email sending to avoid blocking the main thread
 */
@Configuration
@EnableAsync
public class AsyncConfig {
    // Async configuration is enabled through @EnableAsync
    // This allows methods annotated with @Async to run in separate threads

    // Default executor will be used for @Async methods
    // You can customize this by implementing AsyncConfigurer if needed
}