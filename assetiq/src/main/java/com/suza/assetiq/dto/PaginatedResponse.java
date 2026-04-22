package com.suza.assetiq.dto;

import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PaginatedResponse<T> {
    private java.util.List<T> data;
    private int page;
    private int limit;
    private long total;
    private int pages;
}
