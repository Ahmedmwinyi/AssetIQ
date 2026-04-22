package com.suza.assetiq.dto;

import lombok.*;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AssetMovementDTO {
    private String id;
    private String assetId;
    private String fromLocationId;
    private String toLocationId;
    private String fromCustodianId;
    private String toCustodianId;
    private LocalDateTime movementDate;
}
