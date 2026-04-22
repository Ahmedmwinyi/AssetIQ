package com.suza.assetiq.dto;

import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CustodianDTO {
    private String id;
    private String name;
    private String email;
    private String departmentId;
}
