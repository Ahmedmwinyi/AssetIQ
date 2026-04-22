package com.suza.assetiq.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@JsonInclude(JsonInclude.Include.NON_NULL)
public class AssetDTO {
    private String id;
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
    private String status;
    private String serialNumber;
    private String description;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
