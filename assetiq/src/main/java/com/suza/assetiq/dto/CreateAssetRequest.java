package com.suza.assetiq.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreateAssetRequest {
    private String name;
    private String categoryId;
    private BigDecimal purchaseCost;
    private LocalDate purchaseDate;
    private Integer usefulLife;
    private BigDecimal residualValue;
    private String depreciationMethod;
    private BigDecimal depreciationRate;
    private String departmentId;
    private String locationId;
    private String custodianId;
    private String serialNumber;
    private String description;
}
