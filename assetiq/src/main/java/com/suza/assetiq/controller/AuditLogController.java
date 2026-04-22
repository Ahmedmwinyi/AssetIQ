package com.suza.assetiq.controller;

import com.suza.assetiq.dto.*;
import com.suza.assetiq.service.AuditService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/audit-logs")
@Slf4j
public class AuditLogController {

    @Autowired
    private AuditService auditService;

    @GetMapping
    @PreAuthorize("hasAnyRole('admin', 'auditor')")
    public ResponseEntity<ApiResponse<Page<AuditLogDTO>>> getAuditLogs(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        log.info("Fetching audit logs - page: {}, size: {}", page, size);
        Pageable pageable = PageRequest.of(page, size);
        Page<AuditLogDTO> logs = auditService.getAuditLogs(pageable);
        return ResponseEntity.ok(ApiResponse.success(logs, "Audit logs retrieved successfully"));
    }

    @GetMapping("/entity/{entityId}")
    @PreAuthorize("hasAnyRole('admin', 'auditor')")
    public ResponseEntity<ApiResponse<List<AuditLogDTO>>> getAuditLogsForEntity(@PathVariable String entityId) {
        log.info("Fetching audit logs for entity: {}", entityId);
        List<AuditLogDTO> logs = auditService.getAuditLogsForEntity(entityId);
        return ResponseEntity.ok(ApiResponse.success(logs, "Audit logs retrieved successfully"));
    }

    @GetMapping("/user/{userId}")
    @PreAuthorize("hasAnyRole('admin', 'auditor')")
    public ResponseEntity<ApiResponse<List<AuditLogDTO>>> getAuditLogsForUser(@PathVariable String userId) {
        log.info("Fetching audit logs for user: {}", userId);
        List<AuditLogDTO> logs = auditService.getAuditLogsForUser(userId);
        return ResponseEntity.ok(ApiResponse.success(logs, "Audit logs retrieved successfully"));
    }
}
