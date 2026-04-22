package com.suza.assetiq.service;

import com.suza.assetiq.dto.SystemSettingsDTO;
import com.suza.assetiq.entity.SystemSettings;
import com.suza.assetiq.exception.ResourceNotFoundException;
import com.suza.assetiq.repository.SystemSettingsRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@Slf4j
@Transactional
public class SystemSettingsService {

    @Autowired
    private SystemSettingsRepository systemSettingsRepository;

    public SystemSettingsDTO getSystemSettings(String name) {
        SystemSettings settings = systemSettingsRepository.findByName(name)
                .orElseThrow(() -> new ResourceNotFoundException("System settings not found for: " + name));
        return mapToDTO(settings);
    }

    public boolean existsByName(String name) {
        return systemSettingsRepository.existsByName(name);
    }

    public SystemSettingsDTO getOrCreateDefault() {
        String defaultName = "Default";

        if (systemSettingsRepository.existsByName(defaultName)) {
            return getSystemSettings(defaultName);
        }

        // Create minimal default settings - empty/null values
        SystemSettings defaultSettings = SystemSettings.builder()
                .id(UUID.randomUUID().toString())
                .name(defaultName)
                .defaultDepreciationMethod(null)
                .defaultUsefulLife(null)
                .defaultDepreciationRate(null)
                .currencyCode(null)
                .fiscalYearStart(null)
                .fiscalYearEnd(null)
                .organizationAddress(null)
                .organizationPhone(null)
                .organizationEmail(null)
                .institutionName(null)
                .institutionCode(null)
                .institutionAddress(null)
                .contactEmail(null)
                .contactPhone(null)
                .timezone(null)
                .dateFormat(null)
                .emailNotifications(null)
                .auditLogging(null)
                .twoFactorAuth(null)
                .build();

        SystemSettings saved = systemSettingsRepository.save(defaultSettings);
        log.info("Default system settings created with ID: {}", saved.getId());

        return mapToDTO(saved);
    }

    public SystemSettingsDTO updateSystemSettings(String name, SystemSettingsDTO request) {
        SystemSettings settings = systemSettingsRepository.findByName(name)
                .orElseThrow(() -> new ResourceNotFoundException("System settings not found for: " + name));

        // Update depreciation defaults
        if (request.getDefaultDepreciationMethod() != null) {
            settings.setDefaultDepreciationMethod(request.getDefaultDepreciationMethod());
        }
        if (request.getDefaultUsefulLife() != null) {
            settings.setDefaultUsefulLife(request.getDefaultUsefulLife());
        }
        if (request.getDefaultDepreciationRate() != null) {
            settings.setDefaultDepreciationRate(request.getDefaultDepreciationRate());
        }

        // Update organization info
        if (request.getOrganizationAddress() != null) {
            settings.setOrganizationAddress(request.getOrganizationAddress());
        }
        if (request.getOrganizationPhone() != null) {
            settings.setOrganizationPhone(request.getOrganizationPhone());
        }
        if (request.getOrganizationEmail() != null) {
            settings.setOrganizationEmail(request.getOrganizationEmail());
        }

        // Update fiscal settings
        if (request.getFiscalYearStart() != null) {
            settings.setFiscalYearStart(request.getFiscalYearStart());
        }
        if (request.getFiscalYearEnd() != null) {
            settings.setFiscalYearEnd(request.getFiscalYearEnd());
        }
        if (request.getCurrencyCode() != null) {
            settings.setCurrencyCode(request.getCurrencyCode());
        }

        // Update institution info (for frontend)
        if (request.getInstitutionName() != null) {
            settings.setInstitutionName(request.getInstitutionName());
        }
        if (request.getInstitutionCode() != null) {
            settings.setInstitutionCode(request.getInstitutionCode());
        }
        if (request.getInstitutionAddress() != null) {
            settings.setInstitutionAddress(request.getInstitutionAddress());
        }
        if (request.getContactEmail() != null) {
            settings.setContactEmail(request.getContactEmail());
        }
        if (request.getContactPhone() != null) {
            settings.setContactPhone(request.getContactPhone());
        }
        if (request.getTimezone() != null) {
            settings.setTimezone(request.getTimezone());
        }
        if (request.getDateFormat() != null) {
            settings.setDateFormat(request.getDateFormat());
        }

        // Update system preferences
        if (request.getEmailNotifications() != null) {
            settings.setEmailNotifications(request.getEmailNotifications());
        }
        if (request.getAuditLogging() != null) {
            settings.setAuditLogging(request.getAuditLogging());
        }
        if (request.getTwoFactorAuth() != null) {
            settings.setTwoFactorAuth(request.getTwoFactorAuth());
        }

        SystemSettings updated = systemSettingsRepository.save(settings);
        log.info("System settings updated: {}", name);

        return mapToDTO(updated);
    }

    public SystemSettingsDTO createSystemSettings(SystemSettingsDTO request) {
        if (systemSettingsRepository.existsByName(request.getName())) {
            throw new IllegalArgumentException("Settings with name '" + request.getName() + "' already exists");
        }

        SystemSettings settings = SystemSettings.builder()
                .id(UUID.randomUUID().toString())
                .name(request.getName())
                .defaultDepreciationMethod(request.getDefaultDepreciationMethod())
                .defaultUsefulLife(request.getDefaultUsefulLife())
                .defaultDepreciationRate(request.getDefaultDepreciationRate())
                .organizationAddress(request.getOrganizationAddress())
                .organizationPhone(request.getOrganizationPhone())
                .organizationEmail(request.getOrganizationEmail())
                .fiscalYearStart(request.getFiscalYearStart())
                .fiscalYearEnd(request.getFiscalYearEnd())
                .currencyCode(request.getCurrencyCode())
                .institutionName(request.getInstitutionName())
                .institutionCode(request.getInstitutionCode())
                .institutionAddress(request.getInstitutionAddress())
                .contactEmail(request.getContactEmail())
                .contactPhone(request.getContactPhone())
                .timezone(request.getTimezone())
                .dateFormat(request.getDateFormat())
                .emailNotifications(request.getEmailNotifications())
                .auditLogging(request.getAuditLogging())
                .twoFactorAuth(request.getTwoFactorAuth())
                .build();

        SystemSettings saved = systemSettingsRepository.save(settings);
        log.info("System settings created: {} ({})", request.getName(), saved.getId());

        return mapToDTO(saved);
    }

    public void deleteSystemSettings(String name) {
        SystemSettings settings = systemSettingsRepository.findByName(name)
                .orElseThrow(() -> new ResourceNotFoundException("System settings not found for: " + name));
        systemSettingsRepository.delete(settings);
        log.info("System settings deleted: {}", name);
    }

    private SystemSettingsDTO mapToDTO(SystemSettings entity) {
        return SystemSettingsDTO.builder()
                .id(entity.getId())
                .name(entity.getName())
                .defaultDepreciationMethod(entity.getDefaultDepreciationMethod())
                .defaultUsefulLife(entity.getDefaultUsefulLife())
                .defaultDepreciationRate(entity.getDefaultDepreciationRate())
                .organizationAddress(entity.getOrganizationAddress())
                .organizationPhone(entity.getOrganizationPhone())
                .organizationEmail(entity.getOrganizationEmail())
                .fiscalYearStart(entity.getFiscalYearStart())
                .fiscalYearEnd(entity.getFiscalYearEnd())
                .currencyCode(entity.getCurrencyCode())
                // Institution info
                .institutionName(entity.getInstitutionName())
                .institutionCode(entity.getInstitutionCode())
                .institutionAddress(entity.getInstitutionAddress())
                .contactEmail(entity.getContactEmail())
                .contactPhone(entity.getContactPhone())
                .timezone(entity.getTimezone())
                .dateFormat(entity.getDateFormat())
                // System preferences
                .emailNotifications(entity.getEmailNotifications())
                .auditLogging(entity.getAuditLogging())
                .twoFactorAuth(entity.getTwoFactorAuth())
                .createdAt(entity.getCreatedAt())
                .updatedAt(entity.getUpdatedAt())
                .build();
    }
}