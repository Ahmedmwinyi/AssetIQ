package com.suza.assetiq.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;
import java.math.BigDecimal;

@Entity
@Table(name = "system_settings")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SystemSettings {

    @Id
    @Column(columnDefinition = "CHAR(36)")
    private String id;

    @Column(nullable = false, unique = true, length = 255)
    private String name;

    @Column(name = "default_depreciation_method", length = 50)
    private String defaultDepreciationMethod;

    @Column(name = "default_useful_life")
    private Integer defaultUsefulLife;

    @Column(name = "default_depreciation_rate", precision = 5, scale = 2)
    private BigDecimal defaultDepreciationRate;

    @Column(name = "organization_address", length = 500)
    private String organizationAddress;

    @Column(name = "organization_phone", length = 20)
    private String organizationPhone;

    @Column(name = "organization_email", length = 255)
    private String organizationEmail;

    @Column(name = "fiscal_year_start", length = 10)
    private String fiscalYearStart;

    @Column(name = "fiscal_year_end", length = 10)
    private String fiscalYearEnd;

    @Column(name = "currency_code", length = 3)
    private String currencyCode;

    // ===== NEW FIELDS FOR FRONTEND =====
    @Column(name = "institution_name", length = 255)
    private String institutionName;

    @Column(name = "institution_code", length = 50)
    private String institutionCode;

    @Column(name = "institution_address", length = 500)
    private String institutionAddress;

    @Column(name = "contact_email", length = 255)
    private String contactEmail;

    @Column(name = "contact_phone", length = 20)
    private String contactPhone;

    @Column(name = "timezone", length = 50)
    private String timezone;

    @Column(name = "date_format", length = 20)
    private String dateFormat;

    @Column(name = "email_notifications")
    private Boolean emailNotifications;

    @Column(name = "audit_logging")
    private Boolean auditLogging;

    @Column(name = "two_factor_auth")
    private Boolean twoFactorAuth;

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