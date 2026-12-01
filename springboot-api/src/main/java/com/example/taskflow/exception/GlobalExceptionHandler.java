package com.example.taskflow.exception;

import jakarta.servlet.http.HttpServletRequest;
import java.time.Instant;
import java.util.List;
import java.util.NoSuchElementException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

@RestControllerAdvice
public class GlobalExceptionHandler {

  private static final org.slf4j.Logger log =
      org.slf4j.LoggerFactory.getLogger(GlobalExceptionHandler.class);

  public record ApiErrorResponse(
      int statusCode, List<String> messages, String path, Instant timestamp) {}

  private ResponseEntity<ApiErrorResponse> build(
      HttpStatus status, List<String> messages, HttpServletRequest request) {
    return ResponseEntity.status(status)
        .body(
            new ApiErrorResponse(status.value(), messages, request.getRequestURI(), Instant.now()));
  }

  @ExceptionHandler(MethodArgumentNotValidException.class)
  public ResponseEntity<ApiErrorResponse> handleValidation(
      MethodArgumentNotValidException ex, HttpServletRequest request) {
    List<String> errors =
        ex.getBindingResult().getFieldErrors().stream()
            .map(err -> err.getField() + ": " + err.getDefaultMessage())
            .toList();
    return build(HttpStatus.BAD_REQUEST, errors, request);
  }

  /** Constraint violations on query/path parameters, e.g. limit above 100. */
  @ExceptionHandler(HandlerMethodValidationException.class)
  public ResponseEntity<ApiErrorResponse> handleParameterValidation(
      HandlerMethodValidationException ex, HttpServletRequest request) {
    List<String> errors =
        ex.getParameterValidationResults().stream()
            .flatMap(
                result ->
                    result.getResolvableErrors().stream()
                        .map(
                            err ->
                                result.getMethodParameter().getParameterName()
                                    + ": "
                                    + err.getDefaultMessage()))
            .toList();
    return build(HttpStatus.BAD_REQUEST, errors, request);
  }

  /** Malformed JSON, unknown fields, or an invalid enum value. */
  @ExceptionHandler(HttpMessageNotReadableException.class)
  public ResponseEntity<ApiErrorResponse> handleUnreadable(
      HttpMessageNotReadableException ex, HttpServletRequest request) {
    return build(HttpStatus.BAD_REQUEST, List.of("Malformed or invalid request body"), request);
  }

  @ExceptionHandler(MethodArgumentTypeMismatchException.class)
  public ResponseEntity<ApiErrorResponse> handleTypeMismatch(
      MethodArgumentTypeMismatchException ex, HttpServletRequest request) {
    return build(HttpStatus.BAD_REQUEST, List.of(ex.getName() + ": invalid value"), request);
  }

  @ExceptionHandler(NoResourceFoundException.class)
  public ResponseEntity<ApiErrorResponse> handleNoResource(
      NoResourceFoundException ex, HttpServletRequest request) {
    return build(
        HttpStatus.NOT_FOUND,
        List.of("Cannot " + request.getMethod() + " " + request.getRequestURI()),
        request);
  }

  @ExceptionHandler(ResponseStatusException.class)
  public ResponseEntity<ApiErrorResponse> handleResponseStatus(
      ResponseStatusException ex, HttpServletRequest request) {
    HttpStatus status = HttpStatus.resolve(ex.getStatusCode().value());
    if (status == null) status = HttpStatus.BAD_REQUEST;
    String msg = ex.getReason() != null ? ex.getReason() : status.getReasonPhrase();
    return build(status, List.of(msg), request);
  }

  @ExceptionHandler(NoSuchElementException.class)
  public ResponseEntity<ApiErrorResponse> handleNotFound(
      NoSuchElementException ex, HttpServletRequest request) {
    String msg = ex.getMessage() != null ? ex.getMessage() : "Item not found";
    return build(HttpStatus.NOT_FOUND, List.of(msg), request);
  }

  @ExceptionHandler(AccessDeniedException.class)
  public ResponseEntity<ApiErrorResponse> handleAccessDenied(
      AccessDeniedException ex, HttpServletRequest request) {
    return build(
        HttpStatus.FORBIDDEN,
        List.of("You do not have permission to access this resource"),
        request);
  }

  @ExceptionHandler(Exception.class)
  public ResponseEntity<ApiErrorResponse> handleGeneric(Exception ex, HttpServletRequest request) {
    log.error("Unhandled exception on {}", request.getRequestURI(), ex);
    return build(
        HttpStatus.INTERNAL_SERVER_ERROR, List.of("An unexpected server error occurred"), request);
  }
}
