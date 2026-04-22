package com.suza.assetiq.controller;

import com.suza.assetiq.dto.ApiResponse;
import com.suza.assetiq.dto.DepreciationSettingsDTO;
import com.suza.assetiq.service.DepreciationSettingsService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/settings")
@Slf4j
public class DepreciationSettingsController {

    @Autowired
    private DepreciationSettingsService depreciationSettingsService;

    @GetMapping("/depreciation")
    public ResponseEntity<ApiResponse<DepreciationSettingsDTO>> getDepreciationSettings() {
        log.info("Fetching depreciation settings");

        try {
            DepreciationSettingsDTO settings = depreciationSettingsService.getOrCreateDefault();
            return ResponseEntity.ok(ApiResponse.success(
                    settings,
                    "Depreciation settings retrieved successfully"
            ));
        } catch (Exception e) {
            log.error("Error retrieving depreciation settings", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Error retrieving depreciation settings: " + e.getMessage()));
        }
    }

    @PutMapping("/depreciation")
    @PreAuthorize("hasRole('admin')")
    public ResponseEntity<ApiResponse<DepreciationSettingsDTO>> updateDepreciationSettings(
            @RequestBody DepreciationSettingsDTO settings) {
        log.info("Updating depreciation settings");

        try {
            DepreciationSettingsDTO updated = depreciationSettingsService.updateDepreciationSettings("Default", settings);
            return ResponseEntity.ok(ApiResponse.success(
                    updated,
                    "Depreciation settings updated successfully"
            ));
        } catch (Exception e) {
            log.error("Error updating depreciation settings", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Error updating depreciation settings: " + e.getMessage()));
        }
    }
}