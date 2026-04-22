package com.suza.assetiq.controller;

import com.suza.assetiq.dto.ApiResponse;
import com.suza.assetiq.dto.SystemSettingsDTO;
import com.suza.assetiq.service.SystemSettingsService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/settings")
@Slf4j
public class SystemSettingsController {

    @Autowired
    private SystemSettingsService systemSettingsService;


    /**
     * Get system settings by name
     * GET /api/settings/system/{name}
     *
     * Retrieves system settings by name
     *
     * @param name the setting name
     * @return ResponseEntity with SystemSettingsDTO
     */
    @GetMapping("/system/{name}")
    public ResponseEntity<ApiResponse<SystemSettingsDTO>> getSystemSettingsByName(
            @PathVariable String name) {
        log.info("Fetching system settings: {}", name);

        try {
            SystemSettingsDTO settings = systemSettingsService.getSystemSettings(name);

            return ResponseEntity.ok(ApiResponse.success(
                    settings,
                    "System settings retrieved successfully"
            ));
        } catch (Exception e) {
            log.error("Error retrieving system settings: {}", name, e);
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(ApiResponse.error("Settings not found: " + e.getMessage()));
        }
    }

    /**
     * Update system settings by name
     * PUT /api/settings/system/{name}
     *
     * Updates system settings by name
     *
     * @param name the setting name
     * @param settings the updated settings
     * @return ResponseEntity with updated SystemSettingsDTO
     */
    @PutMapping("/system/{name}")
    @PreAuthorize("hasRole('admin')")
    public ResponseEntity<ApiResponse<SystemSettingsDTO>> updateSystemSettingsByName(
            @PathVariable String name,
            @RequestBody SystemSettingsDTO settings) {
        log.info("Updating system settings: {}", name);

        try {
            SystemSettingsDTO updated = systemSettingsService.updateSystemSettings(name, settings);

            return ResponseEntity.ok(ApiResponse.success(
                    updated,
                    "System settings updated successfully"
            ));
        } catch (Exception e) {
            log.error("Error updating system settings: {}", name, e);
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(ApiResponse.error("Error updating settings: " + e.getMessage()));
        }
    }

    /**
     * Create new system settings
     * POST /api/settings/system
     *
     * Creates new system settings with provided values
     *
     * @param settings the settings to create
     * @return ResponseEntity with created SystemSettingsDTO
     */
    @PostMapping("/system")
    @PreAuthorize("hasRole('admin')")
    public ResponseEntity<ApiResponse<SystemSettingsDTO>> createSystemSettings(
            @RequestBody SystemSettingsDTO settings) {
        log.info("Creating new system settings: {}", settings.getName());

        try {
            SystemSettingsDTO created = systemSettingsService.createSystemSettings(settings);

            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(ApiResponse.success(
                            created,
                            "System settings created successfully"
                    ));
        } catch (IllegalArgumentException e) {
            log.warn("Duplicate settings creation attempt: {}", settings.getName());
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(ApiResponse.error("Settings already exists: " + e.getMessage()));
        } catch (Exception e) {
            log.error("Error creating system settings", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Error creating system settings: " + e.getMessage()));
        }
    }

    /**
     * Delete system settings
     * DELETE /api/settings/system/{name}
     *
     * Deletes system settings by name
     *
     * @param name the setting name
     * @return ResponseEntity with success message
     */
    @DeleteMapping("/system/{name}")
    @PreAuthorize("hasRole('admin')")
    public ResponseEntity<ApiResponse<Void>> deleteSystemSettings(
            @PathVariable String name) {
        log.info("Deleting system settings: {}", name);

        try {
            systemSettingsService.deleteSystemSettings(name);

            return ResponseEntity.ok(ApiResponse.success(
                    null,
                    "System settings deleted successfully"
            ));
        } catch (Exception e) {
            log.error("Error deleting system settings: {}", name, e);
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(ApiResponse.error("Error deleting settings: " + e.getMessage()));
        }
    }

    @GetMapping("/system")
    public ResponseEntity<ApiResponse<SystemSettingsDTO>> getSystemSettings() {
        log.info("Fetching system settings");

        try {
            SystemSettingsDTO settings = systemSettingsService.getOrCreateDefault();
            return ResponseEntity.ok(ApiResponse.success(
                    settings,
                    "System settings retrieved successfully"
            ));
        } catch (Exception e) {
            log.error("Error retrieving system settings", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Error retrieving system settings: " + e.getMessage()));
        }
    }

    @PutMapping("/system")
    @PreAuthorize("hasRole('admin')")
    public ResponseEntity<ApiResponse<SystemSettingsDTO>> updateSystemSettings(
            @RequestBody SystemSettingsDTO settings) {
        log.info("Updating system settings");

        try {
            SystemSettingsDTO updated = systemSettingsService.updateSystemSettings("Default", settings);
            return ResponseEntity.ok(ApiResponse.success(
                    updated,
                    "System settings updated successfully"
            ));
        } catch (Exception e) {
            log.error("Error updating system settings", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Error updating system settings: " + e.getMessage()));
        }
    }

    // NEW: Initialize system settings with data from frontend
    @PostMapping("/system/initialize")
    @PreAuthorize("hasRole('admin')")
    public ResponseEntity<ApiResponse<SystemSettingsDTO>> initializeSystemSettings(
            @RequestBody SystemSettingsDTO settings) {
        log.info("Initializing system settings with data from frontend");

        try {
            // Check if settings already exist
            if (systemSettingsService.existsByName("Default")) {
                return ResponseEntity.status(HttpStatus.CONFLICT)
                        .body(ApiResponse.error("System settings already initialized. Use PUT to update."));
            }

            SystemSettingsDTO created = systemSettingsService.createSystemSettings(settings);
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(ApiResponse.success(
                            created,
                            "System settings initialized successfully"
                    ));
        } catch (Exception e) {
            log.error("Error initializing system settings", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Error initializing system settings: " + e.getMessage()));
        }
    }
}