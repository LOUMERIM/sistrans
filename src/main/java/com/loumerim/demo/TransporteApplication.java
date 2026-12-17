package com.loumerim.demo;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class TransporteApplication {

    public static void main(String[] args) {
        SpringApplication.run(TransporteApplication.class, args);
    }
}
