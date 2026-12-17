package com.loumerim.demo.security;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.ldap.core.support.BaseLdapPathContextSource;
import org.springframework.security.authentication.AuthenticationProvider;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.ldap.authentication.BindAuthenticator;
import org.springframework.security.ldap.authentication.LdapAuthenticationProvider;
import org.springframework.security.ldap.authentication.ad.ActiveDirectoryLdapAuthenticationProvider;
import org.springframework.security.ldap.search.FilterBasedLdapUserSearch;
import org.springframework.util.StringUtils;

/**
 * Provider de autenticação dos usuários exceto motoristas
 * via Active Directory.
 *
 */
@Configuration
public class LdapAuthConfig {

    @Value("${app.ldap.user-search-base:ou=people}")
    private String userSearchBase;

    @Value("${app.ldap.user-search-filter:(uid={0})}")
    private String userSearchFilter;

    @Bean
    public AuthenticationProvider adAuthenticationProvider(
            @Value("${AD_URL:}") String adUrl,
            @Value("${AD_DOMAIN:}") String adDomain,
            @Value("${AD_BASE_DN:}") String adBaseDn,
            ObjectProvider<BaseLdapPathContextSource> contextSourceProvider) {

        // --- Produção: Active Directory real (bind por UPN) ---
        if (StringUtils.hasText(adUrl) && StringUtils.hasText(adDomain)) {
            var provider = new ActiveDirectoryLdapAuthenticationProvider(
                    adDomain, adUrl, StringUtils.hasText(adBaseDn) ? adBaseDn : null);
            provider.setConvertSubErrorCodesToExceptions(true);
            provider.setUseAuthenticationRequestCredentials(true);
            return provider;
        }

        // --- Dev: LDAP embutido (bind + busca por uid) ---
        BaseLdapPathContextSource contextSource = contextSourceProvider.getIfAvailable();
        if (contextSource == null) {
            
            return new AuthenticationProvider() {
                @Override
                public Authentication authenticate(Authentication authentication) {
                    throw new BadCredentialsException("Autenticação via AD não está configurada.");
                }
                @Override
                public boolean supports(Class<?> authentication) {
                    return UsernamePasswordAuthenticationToken.class.isAssignableFrom(authentication);
                }
            };
        }
        var bindAuthenticator = new BindAuthenticator(contextSource);
        bindAuthenticator.setUserSearch(
                new FilterBasedLdapUserSearch(userSearchBase, userSearchFilter, contextSource));
        return new LdapAuthenticationProvider(bindAuthenticator);
    }
}
