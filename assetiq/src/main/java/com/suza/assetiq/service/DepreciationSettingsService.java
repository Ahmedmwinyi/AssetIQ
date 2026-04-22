package com.suza.assetiq.service;

import com.suza.assetiq.dto.DepreciationSettingsDTO;
import com.suza.assetiq.entity.DepreciationSettings;
import com.suza.assetiq.exception.ResourceNotFoundException;
import com.suza.assetiq.repository.DepreciationSettingsRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@Slf4j
@Transactional
public class DepreciationSettingsService {

    @Autowired
    private DepreciationSettingsRepository depreciationSettingsRepository;

    /**
     * Get depreciation settings by name
     */
    public DepreciationSettingsDTO getDepreciationSettings(String name) {
        DepreciationSettings settings = depreciationSettingsRepository.findByName(name)
                .orElseThrow(() -> new ResourceNotFoundException("Depreciation settings not found for: " + name));
        return mapToDTO(settings);
    }

    /**
     * Get or create default depreciation settings
     */
    public DepreciationSettingsDTO getOrCreateDefault() {
        String defaultName = "Default";

        if (depreciationSettingsRepository.existsByName(defaultName)) {
            return getDepreciationSettings(defaultName);
        }

        // Create default settings
        DepreciationSettings defaultSettings = DepreciationSettings.builder()
                .id(UUID.randomUUID().toString())
                .name(defaultName)
                .defaultMethod("straight_line")
                .defaultRate(20.0)
                .fiscalYearStart("01-01")
                .currencyCode("TZS")
                .autoCalculate(true)
                .notificationThreshold(10)
                .build();

        DepreciationSettings saved = depreciationSettingsRepository.save(defaultSettings);
        log.info("Default depreciation settings created: {}", saved.getId());

        return mapToDTO(saved);
    }

    /**
     * Update depreciation settings
     */
    public DepreciationSettingsDTO updateDepreciationSettings(String name, DepreciationSettingsDTO request) {
        DepreciationSettings settings = depreciationSettingsRepository.findByName(name)
                .orElseThrow(() -> new ResourceNotFoundException("Depreciation settings not found for: " + name));

        if (request.getDefaultMethod() != null) {
            settings.setDefaultMethod(request.getDefaultMethod());
        }
        if (request.getDefaultRate() != null) {
            settings.setDefaultRate(request.getDefaultRate());
        }
        if (request.getFiscalYearStart() != null) {
            settings.setFiscalYearStart(request.getFiscalYearStart());
        }
        if (request.getCurrencyCode() != null) {
            settings.setCurrencyCode(request.getCurrencyCode());
        }
        if (request.getAutoCalculate() != null) {
            settings.setAutoCalculate(request.getAutoCalculate());
        }
        if (request.getNotificationThreshold() != null) {
            settings.setNotificationThreshold(request.getNotificationThreshold());
        }

        DepreciationSettings updated = depreciationSettingsRepository.save(settings);
        log.info("Depreciation settings updated: {}", name);

        return mapToDTO(updated);
    }

    /**
     * Create new depreciation settings
     */
    public DepreciationSettingsDTO createDepreciationSettings(DepreciationSettingsDTO request) {
        if (depreciationSettingsRepository.existsByName(request.getName())) {
            throw new IllegalArgumentException("Depreciation settings with name '" + request.getName() + "' already exists");
        }

        DepreciationSettings settings = DepreciationSettings.builder()
                .id(UUID.randomUUID().toString())
                .name(request.getName())
                .defaultMethod(request.getDefaultMethod())
                .defaultRate(request.getDefaultRate())
                .fiscalYearStart(request.getFiscalYearStart())
                .currencyCode(request.getCurrencyCode())
                .autoCalculate(request.getAutoCalculate())
                .notificationThreshold(request.getNotificationThreshold())
                .build();

        DepreciationSettings saved = depreciationSettingsRepository.save(settings);
        log.info("Depreciation settings created: {} ({})", request.getName(), saved.getId());

        return mapToDTO(saved);
    }

    /**
     * Delete depreciation settings by name
     */
    public void deleteDepreciationSettings(String name) {
        DepreciationSettings settings = depreciationSettingsRepository.findByName(name)
                .orElseThrow(() -> new ResourceNotFoundException("Depreciation settings not found for: " + name));
        depreciationSettingsRepository.delete(settings);
        log.info("Depreciation settings deleted: {}", name);
    }

    /**
     * Map entity to DTO
     */
    private DepreciationSettingsDTO mapToDTO(DepreciationSettings entity) {
        return DepreciationSettingsDTO.builder()
                .id(entity.getId())
                .name(entity.getName())
                .defaultMethod(entity.getDefaultMethod())
                .defaultRate(entity.getDefaultRate())
                .fiscalYearStart(entity.getFiscalYearStart())
                .currencyCode(entity.getCurrencyCode())
                .autoCalculate(entity.getAutoCalculate())
                .notificationThreshold(entity.getNotificationThreshold())
                .createdAt(entity.getCreatedAt())
                .updatedAt(entity.getUpdatedAt())
                .build();
    }
}