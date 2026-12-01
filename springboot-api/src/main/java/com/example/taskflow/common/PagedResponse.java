package com.example.taskflow.common;

import java.util.List;
import org.springframework.data.domain.Page;

public record PagedResponse<T>(
    List<T> items, int page, int limit, long totalItems, int totalPages) {
  public static <E, T> PagedResponse<T> from(Page<E> pageData, List<T> mappedItems) {
    return new PagedResponse<>(
        mappedItems,
        pageData.getNumber() + 1,
        pageData.getSize(),
        pageData.getTotalElements(),
        pageData.getTotalPages());
  }
}
