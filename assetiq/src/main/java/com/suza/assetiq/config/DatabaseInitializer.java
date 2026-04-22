package com.suza.assetiq.config;

import com.suza.assetiq.entity.User;
import com.suza.assetiq.repository.UserRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.UUID;

@Component
@Slf4j
public class DatabaseInitializer implements CommandLineRunner {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) throws Exception {
        log.info("Starting database initialization...");

        initializeAdminUser();

        log.info("Database initialization completed successfully");
    }

    private void initializeAdminUser() {
        try {
            // Check if admin user already exists
            if (userRepository.existsByEmail("admin@assetiq.com")) {
                log.info("Admin user already exists, skipping creation");
                return;
            }

            // Create admin user
            User adminUser = User.builder()
                    .id(UUID.randomUUID().toString())
                    .email("admin@assetiq.com")
                    .name("System Administrator")
                    .passwordHash(passwordEncoder.encode("Admin@123456"))
                    .role(User.UserRole.admin)
                    .department("Administration")
                    .build();

            User savedAdmin = userRepository.save(adminUser);
            log.info("Admin user created successfully with email: {}", savedAdmin.getEmail());
            log.info("Default password: Admin@123456 (Please change this after first login)");

        } catch (Exception e) {
            log.error("Error creating admin user: {}", e.getMessage(), e);
        }
    }
}
