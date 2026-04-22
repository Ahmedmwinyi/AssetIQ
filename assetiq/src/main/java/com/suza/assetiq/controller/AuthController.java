package com.suza.assetiq.controller;

import com.suza.assetiq.dto.*;
import com.suza.assetiq.service.AuthService;
import com.suza.assetiq.utils.AuthenticationUtil;
import jakarta.validation.Valid;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/auth")
@Slf4j
public class AuthController {
    @Autowired
    private AuthService authService;

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthResponse>> login(@Valid @RequestBody LoginRequest request) {
        log.info("Login attempt for email: {}", request.getEmail());
        AuthResponse response = authService.login(request);
        return ResponseEntity.ok(ApiResponse.success(response, "Login successful"));
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<UserDTO>> getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String email = authentication.getName();

        UserDTO user = authService.getCurrentUser(email);
        return ResponseEntity.ok(ApiResponse.success(user, "User profile retrieved"));
    }

    @PostMapping("/refresh-token")
    public ResponseEntity<ApiResponse<AuthResponse>> refreshToken(@RequestBody RefreshTokenRequest request) {
        log.info("Token refresh requested");
        // Implementation depends on refresh token logic
        return ResponseEntity.ok(ApiResponse.success(null, "Token refreshed"));
    }

    @PostMapping("/logout")
    public ResponseEntity<ApiResponse<Void>> logout() {
        String email = AuthenticationUtil.getCurrentUserEmail();
        log.info("Logout for user: {}", email);

        // Clear the security context
        SecurityContextHolder.clearContext();

        return ResponseEntity.ok(ApiResponse.success(null, "Logout successful"));
    }
}
