package com.suza.assetiq.utils;

import java.math.BigDecimal;
import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.text.NumberFormat;
import java.util.Locale;

public class CurrencyUtil {
    private static final String CURRENCY_FORMAT = "#,##0.00";
    private static final String CURRENCY_SYMBOL = "TZS";

    public static String formatCurrency(BigDecimal amount) {
        if (amount == null) {
            return CURRENCY_SYMBOL + " 0.00";
        }

        DecimalFormatSymbols symbols = new DecimalFormatSymbols(Locale.US);
        DecimalFormat formatter = new DecimalFormat(CURRENCY_FORMAT, symbols);
        return CURRENCY_SYMBOL + " " + formatter.format(amount);
    }

    public static String formatCompactCurrency(BigDecimal amount) {
        if (amount == null) {
            return "TZS 0";
        }

        double value = amount.doubleValue();
        String[] suffixes = {"", "K", "M", "B", "T"};
        int suffixIndex = 0;

        while (value >= 1000 && suffixIndex < suffixes.length - 1) {
            value /= 1000;
            suffixIndex++;
        }

        return String.format("TZS %.2f%s", value, suffixes[suffixIndex]);
    }

    public static BigDecimal parseCurrency(String currencyString) {
        if (currencyString == null || currencyString.isEmpty()) {
            return BigDecimal.ZERO;
        }

        String cleaned = currencyString.replaceAll("[^0-9.]", "");
        try {
            return new BigDecimal(cleaned);
        } catch (NumberFormatException e) {
            return BigDecimal.ZERO;
        }
    }
}