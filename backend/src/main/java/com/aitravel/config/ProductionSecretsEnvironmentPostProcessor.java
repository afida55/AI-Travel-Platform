package com.aitravel.config;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.context.config.ConfigDataEnvironmentPostProcessor;
import org.springframework.boot.env.EnvironmentPostProcessor;
import org.springframework.core.Ordered;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.Profiles;

public final class ProductionSecretsEnvironmentPostProcessor
        implements EnvironmentPostProcessor, Ordered {

    private static final String DEVELOPMENT_DATABASE_PASSWORD = "123456";
    private static final String DEVELOPMENT_ADMIN_PASSWORD = "admin123";
    private static final String DEVELOPMENT_JWT_SECRET =
            "dev-only-secret-dev-only-secret-dev-only-secret";

    @Override
    public void postProcessEnvironment(
            ConfigurableEnvironment environment,
            SpringApplication application
    ) {
        if (!environment.acceptsProfiles(Profiles.of("prod"))) {
            return;
        }

        rejectDevelopmentSecret(
                "DB_PASSWORD",
                environment.getProperty("spring.datasource.password"),
                DEVELOPMENT_DATABASE_PASSWORD
        );
        rejectDevelopmentSecret(
                "ADMIN_PASSWORD",
                environment.getProperty("app.admin.password"),
                DEVELOPMENT_ADMIN_PASSWORD
        );
        rejectDevelopmentSecret(
                "JWT_SECRET",
                environment.getProperty("app.jwt.secret"),
                DEVELOPMENT_JWT_SECRET
        );
    }

    @Override
    public int getOrder() {
        return ConfigDataEnvironmentPostProcessor.ORDER + 1;
    }

    private static void rejectDevelopmentSecret(
            String variable,
            String configuredValue,
            String developmentValue
    ) {
        if (configuredValue == null
                || configuredValue.isBlank()
                || configuredValue.equals(developmentValue)) {
            throw new IllegalStateException(
                    "The production profile requires a non-development " + variable + "."
            );
        }
    }
}
