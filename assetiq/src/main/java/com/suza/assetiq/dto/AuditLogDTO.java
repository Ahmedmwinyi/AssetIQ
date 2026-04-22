package com.suza.assetiq.dto;

import lombok.*;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AuditLogDTO {
    private String id;
    private String action;
    private String entityType;
    private String entityId;
    private String userId;
    private String userName;
    private String details;
    private String ipAddress;
    private LocalDateTime timestamp;
}
