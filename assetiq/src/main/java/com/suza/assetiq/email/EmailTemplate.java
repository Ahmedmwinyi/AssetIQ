package com.suza.assetiq.email;

public enum EmailTemplate {
    WELCOME_USER("welcome-user", "Welcome to Suza AssetIQ System"),
    ACCOUNT_CREATED("account-created", "Your AssetIQ Account Has Been Created"),
    PASSWORD_CHANGED("password-changed", "Your Password Has Been Changed"),
    PASSWORD_RESET("password-reset", "Reset Your AssetIQ Password"),
    LOGIN_NOTIFICATION("login-notification", "New Login Detected - AssetIQ"),
    ACCOUNT_UPDATED("account-updated", "Your Profile Has Been Updated"),
    PASSWORD_RESET_CONFIRMATION("password-reset-confirmation", "Password Reset Successful");

    private final String templateName;
    private final String subject;

    EmailTemplate(String templateName, String subject) {
        this.templateName = templateName;
        this.subject = subject;
    }

    public String getTemplateName() {
        return templateName;
    }

    public String getSubject() {
        return subject;
    }
}