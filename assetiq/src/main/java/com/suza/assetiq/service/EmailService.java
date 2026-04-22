package com.suza.assetiq.service;

import com.suza.assetiq.dto.EmailRequest;
import com.suza.assetiq.email.EmailTemplate;
import java.util.Map;

public interface EmailService {

    /**
     * Send an email with template and variables
     * @param to recipient email
     * @param template email template enum
     * @param variables template variables
     */
    void sendTemplatedEmail(String to, EmailTemplate template, Map<String, Object> variables);

    /**
     * Send a simple text email
     * @param to recipient email
     * @param subject email subject
     * @param body email body
     */
    void sendSimpleEmail(String to, String subject, String body);

    /**
     * Send an HTML email
     * @param to recipient email
     * @param subject email subject
     * @param htmlBody email body (HTML)
     */
    void sendHtmlEmail(String to, String subject, String htmlBody);

    /**
     * Send a welcome email to newly created user
     * @param email user email
     * @param name user name
     * @param temporaryPassword temporary password (if applicable)
     */
    void sendWelcomeEmail(String email, String name, String temporaryPassword);

    /**
     * Send password changed notification
     * @param email user email
     * @param name user name
     */
    void sendPasswordChangedEmail(String email, String name);

    /**
     * Send login notification
     * @param email user email
     * @param name user name
     * @param timestamp login timestamp
     * @param ipAddress user IP address
     */
    void sendLoginNotificationEmail(String email, String name, String timestamp, String ipAddress);

    /**
     * Send account updated notification
     * @param email user email
     * @param name user name
     */
    void sendAccountUpdatedEmail(String email, String name);

    /**
     * Send password reset link
     * @param email user email
     * @param name user name
     * @param resetToken reset token
     */
    void sendPasswordResetEmail(String email, String name, String resetToken);

    /**
     * Send custom email request
     * @param emailRequest email request object
     */
    void sendEmail(EmailRequest emailRequest);

    /**
     * Send email asynchronously
     * @param to recipient email
     * @param template email template
     * @param variables template variables
     */
    void sendTemplatedEmailAsync(String to, EmailTemplate template, Map<String, Object> variables);
}
