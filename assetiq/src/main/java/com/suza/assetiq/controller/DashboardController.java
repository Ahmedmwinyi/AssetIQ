package com.suza.assetiq.controller;

import com.suza.assetiq.dto.*;
import com.suza.assetiq.entity.User;
import com.suza.assetiq.repository.AssetRepository;
import com.suza.assetiq.repository.UserRepository;
import com.suza.assetiq.service.DashboardService;
import com.suza.assetiq.utils.AuthenticationUtil;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;

@RestController
@RequestMapping("/dashboard")
@Slf4j
public class DashboardController {

    @Autowired
    private DashboardService dashboardService;

    @GetMapping("/stats")
    @PreAuthorize("hasAnyRole('admin', 'asset_officer', 'accountant', 'hod', 'auditor')")
    public ResponseEntity<ApiResponse<DashboardStatsDTO>> getDashboardStats(
            @RequestParam(required = false) String departmentId) {
        log.info("Fetching dashboard statistics");

        String userId = AuthenticationUtil.getCurrentUserId();
        String userRole = AuthenticationUtil.getCurrentUserRole();

        DashboardStatsDTO stats = dashboardService.getDashboardStats(userId, userRole, departmentId);
        return ResponseEntity.ok(ApiResponse.success(stats, "Dashboard stats retrieved successfully"));
    }

    @GetMapping("/summary")
    @PreAuthorize("hasAnyRole('admin', 'asset_officer', 'accountant', 'hod', 'auditor')")
    public ResponseEntity<ApiResponse<DashboardStatsDTO>> getDashboardSummary() {
        log.info("Fetching dashboard summary");

        String userId = AuthenticationUtil.getCurrentUserId();
        String userRole = AuthenticationUtil.getCurrentUserRole();

        DashboardStatsDTO summary = dashboardService.getDashboardStats(userId, userRole, null);
        return ResponseEntity.ok(ApiResponse.success(summary, "Dashboard summary retrieved successfully"));
    }
}