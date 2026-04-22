package com.suza.assetiq.dto;

import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreateMovementRequest {
    private String assetId;
    private String toLocationId;
    private String toCustodianId;
    private String fromLocationId;
    private String fromCustodianId;
}
