package com.suza.assetiq.service;

import com.suza.assetiq.dto.CreateUserRequest;
import com.suza.assetiq.dto.UpdateUserRequest;
import com.suza.assetiq.dto.UserDTO;
import com.suza.assetiq.entity.User;
import com.suza.assetiq.exception.DuplicateResourceException;
import com.suza.assetiq.exception.ResourceNotFoundException;
import com.suza.assetiq.repository.UserRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@Slf4j
@Transactional
public class UserManagementService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired(required = false)
    private EmailService emailService;

    public Page<UserDTO> getAllUsers(Pageable pageable) {
        Page<User> users = userRepository.findAll(pageable);
        return users.map(this::mapToDTO);
    }

    public UserDTO getUser(String id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));
        return mapToDTO(user);
    }

    public UserDTO createUser(CreateUserRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new DuplicateResourceException("Email already exists: " + request.getEmail());
        }

        // Generate temporary password
        String temporaryPassword = generateTemporaryPassword();

        User user = User.builder()
                .id(UUID.randomUUID().toString())
                .email(request.getEmail())
                .name(request.getName())
                .passwordHash(passwordEncoder.encode(temporaryPassword))
                .role(User.UserRole.valueOf(request.getRole()))
                .department(request.getDepartment())
                .build();

        User savedUser = userRepository.save(user);
        log.info("User created: {} ({})", request.getEmail(), request.getRole());

        // Send welcome email with temporary password
        if (emailService != null) {
            try {
                emailService.sendWelcomeEmail(savedUser.getEmail(), savedUser.getName(), temporaryPassword);
                log.info("Welcome email sent to: {}", savedUser.getEmail());
            } catch (Exception e) {
                log.warn("Failed to send welcome email to: {}", savedUser.getEmail(), e);
            }
        }

        return mapToDTO(savedUser);
    }

    public UserDTO updateUser(String id, UpdateUserRequest request) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));

        boolean profileChanged = false;

        if (request.getName() != null && !request.getName().equals(user.getName())) {
            user.setName(request.getName());
            profileChanged = true;
        }
        if (request.getDepartment() != null && !request.getDepartment().equals(user.getDepartment())) {
            user.setDepartment(request.getDepartment());
            profileChanged = true;
        }
        if (request.getRole() != null && !request.getRole().equals(user.getRole().name())) {
            user.setRole(User.UserRole.valueOf(request.getRole()));
            profileChanged = true;
        }
        if (request.getAvatar() != null && !request.getAvatar().equals(user.getAvatar())) {
            user.setAvatar(request.getAvatar());
            profileChanged = true;
        }

        User updatedUser = userRepository.save(user);
        log.info("User updated: {}", id);

        // Send account updated email if profile changed
        if (profileChanged && emailService != null) {
            try {
                emailService.sendAccountUpdatedEmail(updatedUser.getEmail(), updatedUser.getName());
                log.info("Account updated email sent to: {}", updatedUser.getEmail());
            } catch (Exception e) {
                log.warn("Failed to send account updated email", e);
            }
        }

        return mapToDTO(updatedUser);
    }

    public void deleteUser(String id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));

        userRepository.delete(user);
        log.info("User deleted: {}", id);
    }

    public UserDTO changePassword(String id, String newPassword) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));

        user.setPasswordHash(passwordEncoder.encode(newPassword));
        User updatedUser = userRepository.save(user);

        log.info("Password changed for user: {}", id);

        // Send password changed notification email
        if (emailService != null) {
            try {
                emailService.sendPasswordChangedEmail(updatedUser.getEmail(), updatedUser.getName());
                log.info("Password changed email sent to: {}", updatedUser.getEmail());
            } catch (Exception e) {
                log.warn("Failed to send password changed email", e);
            }
        }

        return mapToDTO(updatedUser);
    }

    /**
     * Generate a temporary password for new users
     * Password meets security requirements: 8+ chars, uppercase, lowercase, numbers, special chars
     */
    private String generateTemporaryPassword() {
        String chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*";
        StringBuilder password = new StringBuilder();

        // Ensure at least one of each required type
        password.append("Suza"); // Uppercase + lowercase
        password.append("123"); // Numbers
        password.append("@"); // Special character

        // Add random characters to reach 12 characters
        for (int i = 0; i < 5; i++) {
            password.append(chars.charAt((int) (Math.random() * chars.length())));
        }

        return password.toString();
    }

    private UserDTO mapToDTO(User user) {
        return UserDTO.builder()
                .id(user.getId())
                .email(user.getEmail())
                .name(user.getName())
                .role(user.getRole().name())
                .department(user.getDepartment())
                .avatar(user.getAvatar())
                .createdAt(user.getCreatedAt())
                .build();
    }
}