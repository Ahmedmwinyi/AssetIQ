package com.suza.assetiq.dto;

import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UpdateAssetRequest {
    private String name;
    private String locationId;
    private String custodianId;
    private String description;
    private String status;
}
