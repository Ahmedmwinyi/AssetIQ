package com.suza.assetiq.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EmailRequest {
    private String to;
    private String subject;
    private String templateName;
    private Map<String, Object> variables;
    private String plainText;
    private boolean isHtml;

    // Convenience constructor for simple text emails
    public static EmailRequest text(String to, String subject, String body) {
        return EmailRequest.builder()
                .to(to)
                .subject(subject)
                .plainText(body)
                .isHtml(false)
                .build();
    }

    // Convenience constructor for HTML emails
    public static EmailRequest html(String to, String subject, String body) {
        return EmailRequest.builder()
                .to(to)
                .subject(subject)
                .plainText(body)
                .isHtml(true)
                .build();
    }
}