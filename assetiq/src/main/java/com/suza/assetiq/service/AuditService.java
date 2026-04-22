package com.suza.assetiq.service;

import com.suza.assetiq.dto.AuditLogDTO;
import com.suza.assetiq.entity.AuditLog;
import com.suza.assetiq.repository.AuditLogRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@Slf4j
@Transactional
public class AuditService {

    @Autowired
    private AuditLogRepository auditLogRepository;

    public void logAction(String userId, String userName, String action, String entityType,
                          String entityId, String details) {
        AuditLog auditLog = AuditLog.builder()
                .id(UUID.randomUUID().toString())
                .action(action)
                .entityType(entityType)
                .entityId(entityId)
                .userId(userId)
                .userName(userName)
                .details(details)
                .timestamp(LocalDateTime.now())
                .build();

        auditLogRepository.save(auditLog);
        log.info("Audit log created: {} - {} on {} ({})", userName, action, entityType, entityId);
    }

    public Page<AuditLogDTO> getAuditLogs(Pageable pageable) {
        Page<AuditLog> logs = auditLogRepository.findAll(pageable);
        return logs.map(this::mapToDTO);
    }

    public List<AuditLogDTO> getAuditLogsForEntity(String entityId) {
        List<AuditLog> logs = auditLogRepository.findByEntityIdOrderByTimestampDesc(entityId);
        return logs.stream().map(this::mapToDTO).collect(Collectors.toList());
    }

    public List<AuditLogDTO> getAuditLogsForUser(String userId) {
        List<AuditLog> logs = auditLogRepository.findByUserIdOrderByTimestampDesc(userId);
        return logs.stream().map(this::mapToDTO).collect(Collectors.toList());
    }

    public Page<AuditLogDTO> getAuditLogsForEntityType(String entityType, String entityId, Pageable pageable) {
        Page<AuditLog> logs = auditLogRepository.findByEntityTypeAndEntityIdOrderByTimestampDesc(entityType, entityId, pageable);
        return logs.map(this::mapToDTO);
    }

    private AuditLogDTO mapToDTO(AuditLog log) {
        return AuditLogDTO.builder()
                .id(log.getId())
                .action(log.getAction())
                .entityType(log.getEntityType())
                .entityId(log.getEntityId())
                .userId(log.getUserId())
                .userName(log.getUserName())
                .details(log.getDetails())
                .ipAddress(log.getIpAddress())
                .timestamp(log.getTimestamp())
                .build();
    }
}