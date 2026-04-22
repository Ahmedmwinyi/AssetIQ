package com.suza.assetiq.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;
import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SystemSettingsDTO {

    private String id;
    private String name;

    // Depreciation defaults
    private String defaultDepreciationMethod;
    private Integer defaultUsefulLife;
    private BigDecimal defaultDepreciationRate;

    // Organization info
    private String organizationAddress;
    private String organizationPhone;
    private String organizationEmail;

    // Fiscal settings
    private String fiscalYearStart;
    private String fiscalYearEnd;
    private String currencyCode;

    // Institution info (for frontend)
    private String institutionName;
    private String institutionCode;
    private String institutionAddress;
    private String contactEmail;
    private String contactPhone;
    private String timezone;
    private String dateFormat;

    // System preferences
    private Boolean emailNotifications;
    private Boolean auditLogging;
    private Boolean twoFactorAuth;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}