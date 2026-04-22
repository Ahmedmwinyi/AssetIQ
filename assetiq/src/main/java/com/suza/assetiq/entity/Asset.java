package com.suza.assetiq.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "assets", indexes = {@Index(name = "idx_status",
        columnList = "status"),
        @Index(name = "idx_department",
                columnList = "department_id"),
        @Index(name = "idx_category",
                columnList = "category_id")})
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Asset {
    @Id
    @Column(columnDefinition = "CHAR(36)")
    private String id;

    @Column(nullable = false, length = 255)
    private String name;

    @Column(nullable = false, columnDefinition = "CHAR(36)")
    private String categoryId;

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal purchaseCost;

    @Column(nullable = false)
    private LocalDate purchaseDate;

    @Column(nullable = false)
    private Integer usefulLife;

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal residualValue;

    @Column(nullable = false)
    @Enumerated(EnumType.STRING)
    private DepreciationMethod depreciationMethod;

    @Column(precision = 5, scale = 2)
    private BigDecimal depreciationRate;

    @Column(nullable = false, columnDefinition = "CHAR(36)")
    private String departmentId;

    @Column(nullable = false, columnDefinition = "CHAR(36)")
    private String locationId;

    @Column(nullable = false, columnDefinition = "CHAR(36)")
    private String custodianId;

    @Column(nullable = false)
    @Enumerated(EnumType.STRING)
    private AssetStatus status;

    @Column(length = 100)
    private String serialNumber;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
        if (this.status == null) {
            this.status = AssetStatus.active;
        }
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }

    public enum DepreciationMethod {
        straight_line,
        reducing_balance
    }

    public enum AssetStatus {
        active,
        disposed,
        fully_depreciated
    }
}
