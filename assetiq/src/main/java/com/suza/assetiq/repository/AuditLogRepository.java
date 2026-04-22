package com.suza.assetiq.repository;

import com.suza.assetiq.entity.AuditLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AuditLogRepository extends JpaRepository<AuditLog, String> {
    List<AuditLog> findByEntityIdOrderByTimestampDesc(String entityId);
    Page<AuditLog> findAll(org.springframework.data.domain.Pageable pageable);
    List<AuditLog> findByUserIdOrderByTimestampDesc(String userId);
    Page<AuditLog> findByEntityTypeAndEntityIdOrderByTimestampDesc(String entityType, String entityId, Pageable pageable);
}
