package com.velopay;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cache.annotation.EnableCaching;

@SpringBootApplication
@EnableCaching
public class VeloPayApplication {

    public static void main(String[] args) {
        SpringApplication.run(VeloPayApplication.class, args);
    }
}
