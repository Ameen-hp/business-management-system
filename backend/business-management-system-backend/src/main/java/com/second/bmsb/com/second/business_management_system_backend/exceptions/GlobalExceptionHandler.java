
package com.second.bmsb.com.second.business_management_system_backend.exceptions;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ExceptionHandler;

@ControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log =
            LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(InvalidData.class)
    public ResponseEntity<ErrorResponse> handleInvalidData(InvalidData ex) {

        log.warn("Invalid data: {}", ex.getMessage(), ex);

        ErrorResponse errorResponse = new ErrorResponse(ex.getMessage());

        return new ResponseEntity<>(
                errorResponse,
                HttpStatus.BAD_REQUEST
        );
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> handleException(Exception ex) {

    	
    	 System.err.println("========== GLOBAL EXCEPTION HANDLER ==========");
    	    ex.printStackTrace();
    	    System.err.println("===============================================");

        // Print the complete exception and stack trace.
        log.error("Unexpected error occurred:", ex);

        ErrorResponse errorResponse =
                new ErrorResponse("An unexpected error occurred.");

        return new ResponseEntity<>(
                errorResponse,
                HttpStatus.INTERNAL_SERVER_ERROR
        );
    }
}
