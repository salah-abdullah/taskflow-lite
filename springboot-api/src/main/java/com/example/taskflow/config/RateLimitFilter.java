package com.example.taskflow.config;

import io.github.bucket4j.Bandwidth;
import io.github.bucket4j.Bucket;
import io.github.bucket4j.ConsumptionProbe;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Duration;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Per-client-IP rate limiting (in memory, so per instance). Limits per minute, kept in sync with
 * the {@code @Throttle} values in the Nest API: login 5, register 5, refresh/logout 20, everything
 * else 100.
 */
@Component
public class RateLimitFilter extends OncePerRequestFilter {

  private record Rule(String name, int perMinute) {}

  private static final Rule LOGIN = new Rule("login", 5);
  private static final Rule REGISTER = new Rule("register", 5);
  private static final Rule TOKEN = new Rule("token", 20);
  private static final Rule DEFAULT = new Rule("default", 100);

  private static final int MAX_TRACKED_CLIENTS = 10_000;
  private static final long IDLE_NANOS = Duration.ofMinutes(10).toNanos();

  private static final class Entry {
    final Bucket bucket;
    volatile long lastUsedNanos = System.nanoTime();

    Entry(Bucket bucket) {
      this.bucket = bucket;
    }
  }

  private final ConcurrentHashMap<String, Entry> entries = new ConcurrentHashMap<>();
  private final ApiErrorWriter errorWriter;

  public RateLimitFilter(ApiErrorWriter errorWriter) {
    this.errorWriter = errorWriter;
  }

  @Override
  protected void doFilterInternal(
      HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
      throws ServletException, IOException {
    if ("OPTIONS".equals(request.getMethod())) {
      filterChain.doFilter(request, response);
      return;
    }

    Rule rule = ruleFor(request);
    ConsumptionProbe probe =
        entryFor(rule, request.getRemoteAddr()).bucket.tryConsumeAndReturnRemaining(1);
    if (probe.isConsumed()) {
      filterChain.doFilter(request, response);
      return;
    }

    long retryAfterSeconds =
        Math.max(1, Duration.ofNanos(probe.getNanosToWaitForRefill()).toSeconds());
    response.setHeader("Retry-After", String.valueOf(retryAfterSeconds));
    errorWriter.write(
        request, response, HttpStatus.TOO_MANY_REQUESTS, "Too many requests. Try again later.");
  }

  private Rule ruleFor(HttpServletRequest request) {
    if ("POST".equals(request.getMethod())) {
      switch (request.getRequestURI()) {
        case "/auth/login":
          return LOGIN;
        case "/auth/register":
          return REGISTER;
        case "/auth/refresh":
        case "/auth/logout":
          return TOKEN;
        default:
          break;
      }
    }
    return DEFAULT;
  }

  private Entry entryFor(Rule rule, String clientIp) {
    if (entries.size() > MAX_TRACKED_CLIENTS) {
      long now = System.nanoTime();
      entries.values().removeIf(e -> now - e.lastUsedNanos > IDLE_NANOS);
    }
    Entry entry =
        entries.computeIfAbsent(
            rule.name() + ":" + clientIp,
            k ->
                new Entry(
                    Bucket.builder()
                        .addLimit(
                            Bandwidth.builder()
                                .capacity(rule.perMinute())
                                .refillIntervally(rule.perMinute(), Duration.ofMinutes(1))
                                .build())
                        .build()));
    entry.lastUsedNanos = System.nanoTime();
    return entry;
  }
}
