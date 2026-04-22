package com.suza.assetiq.utils;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

/**
 * Utility class for extracting request-related information
 */
@Component
public class RequestUtil {

    /**
     * Get client IP address from HTTP request
     * Handles proxy scenarios and X-Forwarded-For header
     *
     * @return Client IP address
     */
    public String getClientIpAddress() {
        try {
            ServletRequestAttributes attributes = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
            if (attributes == null) {
                return "Unknown";
            }

            HttpServletRequest request = attributes.getRequest();

            // Check X-Forwarded-For header (for requests through proxy)
            String xForwardedFor = request.getHeader("X-Forwarded-For");
            if (xForwardedFor != null && !xForwardedFor.isEmpty()) {
                return xForwardedFor.split(",")[0].trim();
            }

            // Check X-Real-IP header (for nginx proxy)
            String xRealIp = request.getHeader("X-Real-IP");
            if (xRealIp != null && !xRealIp.isEmpty()) {
                return xRealIp;
            }

            // Get direct remote address
            return request.getRemoteAddr();
        } catch (Exception e) {
            return "Unknown";
        }
    }

    /**
     * Get user agent from HTTP request
     *
     * @return User agent string
     */
    public String getUserAgent() {
        try {
            ServletRequestAttributes attributes = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
            if (attributes == null) {
                return "Unknown";
            }

            HttpServletRequest request = attributes.getRequest();
            return request.getHeader("User-Agent");
        } catch (Exception e) {
            return "Unknown";
        }
    }

    /**
     * Get request origin/referer
     *
     * @return Origin or referer header
     */
    public String getRequestOrigin() {
        try {
            ServletRequestAttributes attributes = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
            if (attributes == null) {
                return "Unknown";
            }

            HttpServletRequest request = attributes.getRequest();
            String origin = request.getHeader("Origin");
            if (origin != null && !origin.isEmpty()) {
                return origin;
            }

            String referer = request.getHeader("Referer");
            return referer != null ? referer : "Unknown";
        } catch (Exception e) {
            return "Unknown";
        }
    }
}