package com.suza.assetiq.controller;

import com.suza.assetiq.dto.ApiResponse;
import com.suza.assetiq.dto.CreateUserRequest;
import com.suza.assetiq.dto.UserDTO;
import com.suza.assetiq.service.AuthService;
import jakarta.validation.Valid;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/users-management")
@Slf4j
public class UserController {

    @Autowired
    private AuthService authService;


    @PostMapping
    @PreAuthorize("hasRole('admin')")
    public ResponseEntity<ApiResponse<UserDTO>> createUser(
            @Valid @RequestBody CreateUserRequest request) {

        log.info("Creating new user with email: {}", request.getEmail());

        UserDTO user = authService.createUser(request);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(user, "User created successfully"));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('admin')")
    public ResponseEntity<ApiResponse<UserDTO>> getUser(@PathVariable String id) {
        log.info("Fetching user with id: {}", id);
        // Implementation would fetch user from repository
        return ResponseEntity.ok(ApiResponse.success(null, "User retrieved"));
    }
}
