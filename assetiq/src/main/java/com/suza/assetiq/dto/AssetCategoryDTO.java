package com.suza.assetiq.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AssetCategoryDTO {
    private String id;
    private String name;
    private String defaultDepreciationMethod;
    private Integer defaultUsefulLife;
    private BigDecimal defaultDepreciationRate;
}
