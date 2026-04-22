package com.suza.assetiq.service;

import com.suza.assetiq.dto.DepreciationScheduleRowDTO;
import com.suza.assetiq.entity.Asset;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.time.temporal.ChronoUnit;

@Service
@Slf4j
public class DepreciationService {

    // Straight-Line Depreciation calculation
    public BigDecimal calculateSLD(BigDecimal purchaseCost, BigDecimal residualValue,
                                   Integer usefulLife, Integer yearsDepreciated) {
        BigDecimal depreciableAmount = purchaseCost.subtract(residualValue);
        BigDecimal annualDepreciation = depreciableAmount.divide(
                new BigDecimal(usefulLife), 4, java.math.RoundingMode.HALF_UP
        );

        BigDecimal accumulated = annualDepreciation.multiply(new BigDecimal(yearsDepreciated));
        BigDecimal nbv = purchaseCost.subtract(accumulated);

        if (nbv.compareTo(residualValue) < 0) {
            nbv = residualValue;
        }

        return nbv;
    }

    // Reducing Balance Depreciation calculation
    public BigDecimal calculateRBD(BigDecimal purchaseCost, BigDecimal residualValue,
                                   BigDecimal rate, Integer yearsDepreciated) {
        BigDecimal value = purchaseCost;
        BigDecimal rateDecimal = rate.divide(new BigDecimal(100), 4, java.math.RoundingMode.HALF_UP);

        for (int year = 0; year < yearsDepreciated; year++) {
            BigDecimal depreciation = value.multiply(rateDecimal);
            value = value.subtract(depreciation);

            if (value.compareTo(residualValue) < 0) {
                value = residualValue;
                break;
            }
        }

        return value;
    }

    // Generate depreciation schedule
    public List<DepreciationScheduleRowDTO> getDepreciationSchedule(Asset asset) {
        List<DepreciationScheduleRowDTO> schedule = new ArrayList<>();

        BigDecimal opening = asset.getPurchaseCost();
        BigDecimal accumulated = BigDecimal.ZERO;

        for (int year = 1; year <= asset.getUsefulLife(); year++) {
            BigDecimal depreciation;
            BigDecimal closing;

            if (asset.getDepreciationMethod() == Asset.DepreciationMethod.straight_line) {
                BigDecimal depreciableAmount = asset.getPurchaseCost().subtract(asset.getResidualValue());
                depreciation = depreciableAmount.divide(
                        new BigDecimal(asset.getUsefulLife()), 2, java.math.RoundingMode.HALF_UP
                );
                accumulated = accumulated.add(depreciation);
                closing = asset.getPurchaseCost().subtract(accumulated);

                if (closing.compareTo(asset.getResidualValue()) < 0) {
                    closing = asset.getResidualValue();
                }
            } else {
                depreciation = opening.multiply(
                        asset.getDepreciationRate().divide(new BigDecimal(100), 4, java.math.RoundingMode.HALF_UP)
                );
                accumulated = accumulated.add(depreciation);
                closing = opening.subtract(depreciation);

                if (closing.compareTo(asset.getResidualValue()) < 0) {
                    closing = asset.getResidualValue();
                }
            }

            schedule.add(DepreciationScheduleRowDTO.builder()
                    .year(year)
                    .opening(opening)
                    .depreciation(depreciation)
                    .accumulated(accumulated)
                    .closing(closing)
                    .build());

            opening = closing;
        }

        return schedule;
    }

    // Get Net Book Value for an asset
    public BigDecimal getNetBookValue(Asset asset) {
        long yearsDepreciated = ChronoUnit.YEARS.between(asset.getPurchaseDate(), LocalDate.now());

        if (yearsDepreciated > asset.getUsefulLife()) {
            yearsDepreciated = asset.getUsefulLife();
        }

        if (asset.getDepreciationMethod() == Asset.DepreciationMethod.straight_line) {
            return calculateSLD(asset.getPurchaseCost(), asset.getResidualValue(),
                    asset.getUsefulLife(), (int) yearsDepreciated);
        } else {
            return calculateRBD(asset.getPurchaseCost(), asset.getResidualValue(),
                    asset.getDepreciationRate(), (int) yearsDepreciated);
        }
    }

    // Get accumulated depreciation
    public BigDecimal getAccumulatedDepreciation(Asset asset) {
        BigDecimal nbv = getNetBookValue(asset);
        return asset.getPurchaseCost().subtract(nbv);
    }
}

