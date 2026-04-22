package com.suza.assetiq.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Entity
@Table(name = "depreciation_settings")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DepreciationSettings {
    @Id
    @Column(columnDefinition = "CHAR(36)")
    private String id;

    @Column(nullable = false, length = 50)
    private String name = "Default";

    @Column(name = "default_method", nullable = false, length = 50)
    private String defaultMethod = "straight_line";

    @Column(name = "default_rate")
    private Double defaultRate = 20.0;

    @Column(name = "fiscal_year_start", nullable = false, length = 10)
    private String fiscalYearStart = "01-01";

    @Column(name = "currency_code", nullable = false, length = 3)
    private String currencyCode = "TZS";

    @Column(name = "auto_calculate")
    private Boolean autoCalculate = true;

    @Column(name = "notification_threshold")
    private Integer notificationThreshold = 10;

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