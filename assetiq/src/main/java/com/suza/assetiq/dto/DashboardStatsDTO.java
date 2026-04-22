package com.suza.assetiq.dto;

import lombok.*;
import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DashboardStatsDTO {
    private Long totalAssets;
    private Long activeAssets;
    private Long disposedAssets;
    private Long fullyDepreciatedAssets;
    private BigDecimal totalValue;
    private BigDecimal totalDepreciation;
    private BigDecimal netBookValue;
}