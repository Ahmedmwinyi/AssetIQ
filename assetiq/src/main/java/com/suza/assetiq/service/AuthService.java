package com.suza.assetiq.service;

import com.suza.assetiq.dto.AuthResponse;
import com.suza.assetiq.dto.CreateUserRequest;
import com.suza.assetiq.dto.LoginRequest;
import com.suza.assetiq.dto.UserDTO;
import com.suza.assetiq.entity.User;
import com.suza.assetiq.exception.DuplicateResourceException;
import com.suza.assetiq.exception.ResourceNotFoundException;
import com.suza.assetiq.repository.UserRepository;
import com.suza.assetiq.security.JwtTokenProvider;
import com.suza.assetiq.utils.RequestUtil;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.UUID;

@Service
@Slf4j
@Transactional
public class AuthService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private AuthenticationManager authenticationManager;

    @Autowired
    private JwtTokenProvider tokenProvider;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired(required = false)
    private EmailService emailService;

    @Autowired(required = false)
    private RequestUtil requestUtil;

    public AuthResponse login(LoginRequest request) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        request.getEmail(),
                        request.getPassword()
                )
        );

        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        String token = tokenProvider.generateToken(authentication);
        String refreshToken = tokenProvider.generateRefreshToken(request.getEmail());

        // Send login notification email asynchronously
        if (emailService != null) {
            try {
                String ipAddress = requestUtil != null ? requestUtil.getClientIpAddress() : "Unknown";
                String timestamp = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss"));
                emailService.sendLoginNotificationEmail(user.getEmail(), user.getName(), timestamp, ipAddress);
            } catch (Exception e) {
                log.warn("Failed to send login notification email", e);
            }
        }

        UserDTO userDTO = UserDTO.builder()
                .id(user.getId())
                .email(user.getEmail())
                .name(user.getName())
                .role(user.getRole().name())
                .department(user.getDepartment())
                .avatar(user.getAvatar())
                .createdAt(user.getCreatedAt())
                .build();

        return AuthResponse.builder()
                .token(token)
                .refreshToken(refreshToken)
                .user(userDTO)
                .build();
    }

    public UserDTO getCurrentUser(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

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

    public UserDTO createUser(CreateUserRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new DuplicateResourceException("Email already exists");
        }

        User user = User.builder()
                .id(UUID.randomUUID().toString())
                .email(request.getEmail())
                .name(request.getName())
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .role(User.UserRole.valueOf(request.getRole()))
                .department(request.getDepartment())
                .build();

        User savedUser = userRepository.save(user);

        // Send welcome email asynchronously
        if (emailService != null) {
            try {
                emailService.sendWelcomeEmail(savedUser.getEmail(), savedUser.getName(), null);
                log.info("Welcome email sent to: {}", savedUser.getEmail());
            } catch (Exception e) {
                log.warn("Failed to send welcome email", e);
            }
        }

        return UserDTO.builder()
                .id(savedUser.getId())
                .email(savedUser.getEmail())
                .name(savedUser.getName())
                .role(savedUser.getRole().name())
                .department(savedUser.getDepartment())
                .build();
    }
}
