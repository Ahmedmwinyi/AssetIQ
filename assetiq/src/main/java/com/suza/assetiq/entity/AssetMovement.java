package com.suza.assetiq.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "asset_movements", indexes = {
        @Index(name = "idx_asset", columnList = "asset_id"),
        @Index(name = "idx_movement_date", columnList = "movement_date")})
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AssetMovement {
    @Id
    @Column(columnDefinition = "CHAR(36)")
    private String id;

    @Column(nullable = false, columnDefinition = "CHAR(36)")
    private String assetId;

    @Column(columnDefinition = "CHAR(36)")
    private String fromLocationId;

    @Column(nullable = false, columnDefinition = "CHAR(36)")
    private String toLocationId;

    @Column(columnDefinition = "CHAR(36)")
    private String fromCustodianId;

    @Column(nullable = false, columnDefinition = "CHAR(36)")
    private String toCustodianId;

    @Column(nullable = false)
    private LocalDateTime movementDate;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}
