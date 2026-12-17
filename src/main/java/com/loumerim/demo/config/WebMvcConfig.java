package com.loumerim.demo.config;

import com.loumerim.demo.service.AuditoriaInterceptor;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * Web MVC configuration that wires the {@link AuditoriaInterceptor} into the
 * Spring request pipeline.
 *
 * <p>The interceptor is bound to every {@code /api/**} path except the
 * authentication endpoints ({@code /api/auth/**}) — which are audited
 * explicitly by {@code AuditAuthLogger} — and the audit endpoints
 * themselves ({@code /api/audit/**}) to avoid self-referential noise.</p>
 */
@Configuration
@RequiredArgsConstructor
public class WebMvcConfig implements WebMvcConfigurer {

    private final AuditoriaInterceptor auditoriaInterceptor;

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(auditoriaInterceptor)
                .addPathPatterns("/api/**")
                .excludePathPatterns("/api/auth/**", "/api/audit/**");
    }
}
