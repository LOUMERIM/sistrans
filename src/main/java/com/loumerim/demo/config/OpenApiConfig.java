package com.loumerim.demo.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Configuração do OpenAPI/Swagger.
 *
 * O springdoc gera automaticamente os contratos a partir dos @RestController,
 * DTOs e validações. Aqui só definimos os metadados e o esquema de segurança
 * (JWT Bearer), para o botão "Authorize" da Swagger UI funcionar: cole o token
 * do /api/auth/login e as chamadas protegidas passam a enviar o header.
 *
 *   Swagger UI:  /swagger-ui.html
 *   OpenAPI JSON: /v3/api-docs
 */
@Configuration
public class OpenApiConfig {

    private static final String ESQUEMA_JWT = "bearer-jwt";

    @Bean
    public OpenAPI sisTranOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("SisTran API")
                        .version("v1")
                        .description("Contratos da API do SisTran — Sistema de Gestão de "
                                + "Transporte. Autenticação via JWT (Bearer).")
                        .contact(new Contact().name("SisTran"))
                        .license(new License().name("Uso interno")))
                .addSecurityItem(new SecurityRequirement().addList(ESQUEMA_JWT))
                .components(new Components().addSecuritySchemes(ESQUEMA_JWT,
                        new SecurityScheme()
                                .name(ESQUEMA_JWT)
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("bearer")
                                .bearerFormat("JWT")));
    }
}
