package com.suza.assetiq.dto;

import lombok.*;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DepreciationScheduleRowDTO {
    private Integer year;
    private BigDecimal opening;
    private BigDecimal depreciation;
    private BigDecimal accumulated;
    private BigDecimal closing;
}
