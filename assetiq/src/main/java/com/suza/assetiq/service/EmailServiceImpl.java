package com.suza.assetiq.service;

import com.suza.assetiq.dto.EmailRequest;
import com.suza.assetiq.email.EmailTemplate;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.thymeleaf.TemplateEngine;
import org.thymeleaf.context.Context;

import java.io.UnsupportedEncodingException;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.HashMap;
import java.util.Map;

@Service
@Slf4j
public class EmailServiceImpl implements EmailService {

    @Autowired
    private JavaMailSender mailSender;

    @Autowired(required = false)
    private TemplateEngine templateEngine;

    @Value("${app.mail.from:noreply@assetiq.com}")
    private String fromEmail;

    @Value("${app.mail.from-name:AssetIQ System}")
    private String fromName;

    @Value("${app.base-url:http://localhost:3000}")
    private String baseUrl;

    @Override
    public void sendTemplatedEmail(String to, EmailTemplate template, Map<String, Object> variables) {
        try {
            EmailRequest emailRequest = EmailRequest.builder()
                    .to(to)
                    .subject(template.getSubject())
                    .templateName(template.getTemplateName())
                    .variables(variables)
                    .isHtml(true)
                    .build();

            sendEmail(emailRequest);
        } catch (Exception e) {
            log.error("Error sending templated email to: {} with template: {}", to, template.getTemplateName(), e);
            // Don't throw - email should not block the main flow
        }
    }

    @Override
    public void sendSimpleEmail(String to, String subject, String body) {
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(fromEmail);
            message.setTo(to);
            message.setSubject(subject);
            message.setText(body);

            mailSender.send(message);
            log.info("Simple email sent successfully to: {}", to);
        } catch (Exception e) {
            log.error("Error sending simple email to: {}", to, e);
        }
    }

    @Override
    public void sendHtmlEmail(String to, String subject, String htmlBody) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setFrom(fromEmail, fromName);
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(htmlBody, true); // true = isHtml

            mailSender.send(message);
            log.info("HTML email sent successfully to: {}", to);
        } catch (MessagingException e) {
            log.error("Error sending HTML email to: {}", to, e);
        } catch (UnsupportedEncodingException e) {
            throw new RuntimeException(e);
        }
    }

    @Override
    public void sendWelcomeEmail(String email, String name, String temporaryPassword) {
        Map<String, Object> variables = new HashMap<>();
        variables.put("userName", name);
        variables.put("userEmail", email);
        variables.put("temporaryPassword", temporaryPassword != null ? temporaryPassword : "");
        variables.put("loginUrl", baseUrl + "/login");
        variables.put("currentYear", LocalDateTime.now().getYear());

        sendTemplatedEmail(email, EmailTemplate.WELCOME_USER, variables);
    }

    @Override
    public void sendPasswordChangedEmail(String email, String name) {
        Map<String, Object> variables = new HashMap<>();
        variables.put("userName", name);
        variables.put("userEmail", email);
        variables.put("changedAt", LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss")));
        variables.put("supportUrl", baseUrl + "/support");
        variables.put("currentYear", LocalDateTime.now().getYear());

        sendTemplatedEmail(email, EmailTemplate.PASSWORD_CHANGED, variables);
    }

    @Override
    public void sendLoginNotificationEmail(String email, String name, String timestamp, String ipAddress) {
        Map<String, Object> variables = new HashMap<>();
        variables.put("userName", name);
        variables.put("userEmail", email);
        variables.put("loginTime", timestamp);
        variables.put("ipAddress", ipAddress != null ? ipAddress : "Unknown");
        variables.put("accountSecurityUrl", baseUrl + "/account/security");
        variables.put("currentYear", LocalDateTime.now().getYear());

        sendTemplatedEmail(email, EmailTemplate.LOGIN_NOTIFICATION, variables);
    }

    @Override
    public void sendAccountUpdatedEmail(String email, String name) {
        Map<String, Object> variables = new HashMap<>();
        variables.put("userName", name);
        variables.put("userEmail", email);
        variables.put("updatedAt", LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss")));
        variables.put("profileUrl", baseUrl + "/profile");
        variables.put("currentYear", LocalDateTime.now().getYear());

        sendTemplatedEmail(email, EmailTemplate.ACCOUNT_UPDATED, variables);
    }

    @Override
    public void sendPasswordResetEmail(String email, String name, String resetToken) {
        Map<String, Object> variables = new HashMap<>();
        variables.put("userName", name);
        variables.put("userEmail", email);
        variables.put("resetLink", baseUrl + "/reset-password?token=" + resetToken);
        variables.put("expirationTime", "24 hours");
        variables.put("currentYear", LocalDateTime.now().getYear());

        sendTemplatedEmail(email, EmailTemplate.PASSWORD_RESET, variables);
    }

    @Override
    public void sendEmail(EmailRequest emailRequest) {
        try {
            if (emailRequest.getTemplateName() != null && templateEngine != null) {
                sendTemplatedEmailInternal(emailRequest);
            } else if (emailRequest.isHtml()) {
                sendHtmlEmail(emailRequest.getTo(), emailRequest.getSubject(), emailRequest.getPlainText());
            } else {
                sendSimpleEmail(emailRequest.getTo(), emailRequest.getSubject(), emailRequest.getPlainText());
            }
        } catch (Exception e) {
            log.error("Error sending email to: {}", emailRequest.getTo(), e);
        }
    }

    @Override
    @Async
    public void sendTemplatedEmailAsync(String to, EmailTemplate template, Map<String, Object> variables) {
        sendTemplatedEmail(to, template, variables);
    }

    /**
     * Internal method to send templated email using Thymeleaf
     */
    private void sendTemplatedEmailInternal(EmailRequest emailRequest) throws MessagingException {
        try {
            // Create Thymeleaf context with variables
            Context context = new Context();
            if (emailRequest.getVariables() != null) {
                context.setVariables(emailRequest.getVariables());
            }
            context.setVariable("baseUrl", baseUrl);

            // Process the template
            String htmlContent = templateEngine.process(emailRequest.getTemplateName(), context);

            // Send HTML email
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setFrom(fromEmail, fromName);
            helper.setTo(emailRequest.getTo());
            helper.setSubject(emailRequest.getSubject());
            helper.setText(htmlContent, true);

            mailSender.send(message);
            log.info("Templated email sent successfully to: {} using template: {}",
                    emailRequest.getTo(), emailRequest.getTemplateName());
        } catch (MessagingException e) {
            log.error("Error sending templated email to: {} with template: {}",
                    emailRequest.getTo(), emailRequest.getTemplateName(), e);
            throw e;
        } catch (UnsupportedEncodingException e) {
            throw new RuntimeException(e);
        }
    }
}
