package com.suza.assetiq.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DepreciationSettingsDTO {
    private String id;
    private String name;
    private String defaultMethod;
    private Double defaultRate;
    private String fiscalYearStart;
    private String currencyCode;
    private Boolean autoCalculate;
    private Integer notificationThreshold;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}